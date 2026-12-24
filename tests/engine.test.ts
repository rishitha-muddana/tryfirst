import { describe, expect, it } from 'vitest'
import { atLeast } from '../src/space/bound.ts'
import { catalog, handling, kind } from '../src/space/catalog.ts'
import { problems } from '../src/space/check.ts'
import { loadingOrder, pack } from '../src/space/pack.ts'
import { random } from '../src/random.ts'
import type { Load, Piece, Placed, Size, Turn } from '../src/space/types.ts'
import { vehicle, vehicles } from '../src/space/vehicles.ts'

const van = vehicle('van')
let made = 0
const thing = (id: string, size: Size = kind(id).sizes[1], extra: Partial<Piece> = {}): Piece => ({ ...handling(kind(id)), id: `${id}${made++}`, group: `${id}${size}`, name: id, size, ...extra })
const put = (piece: Piece, at: Placed['at'], turn: Turn = [0, 1, 2]): Placed => ({ piece, at, turn })

describe('the checker', () => {
  const box = () => thing('box')
  it('accepts a sound load', () => expect(problems([put(box(), [0, 0, 0]), put(box(), [18, 0, 0]), put(box(), [0, 0, 16])], van)).toEqual([]))
  const cases: [string, Load, RegExp][] = [
    ['two things in one place', [put(box(), [0, 0, 0]), put(box(), [10, 0, 0])], /same place/],
    ['something through the wall', [put(box(), [100, 0, 0])], /sticks out/],
    ['a floating box', [put(box(), [0, 0, 20])], /not held up/],
    ['a box hanging off an edge', [put(box(), [0, 0, 0]), put(box(), [10, 0, 16])], /not held up/],
    ['a washing machine on its side', [put(thing('washing machine'), [0, 0, 0], [2, 1, 0])], /stay upright/],
    ['a box on a TV', [put(thing('TV'), [0, 0, 0]), put(thing('box', [20, 7, 10]), [0, 0, 31])], /resting on TV/],
    ['a dresser on a mattress', [put(thing('queen mattress'), [0, 0, 0]), put(thing('dresser'), [0, 0, 11])], /resting on queen mattress/],
    ['a box on the edge of a standing mattress', [put(thing('queen mattress', [80, 50, 14]), [0, 0, 0], [0, 2, 1]), put(thing('box', [18, 14, 5]), [0, 0, 50])], /resting on queen mattress/],
    ['a piece walled in by an earlier one', [put(box(), [30, 0, 0]), put(box(), [0, 0, 0])], /block the way/],
    ['the top box going in first', [put(box(), [0, 0, 16]), put(box(), [0, 0, 0])], /holds it up/],
    ['too much weight', [put(thing('box', [18, 18, 16], { pounds: 5000 }), [0, 0, 0])], /over the 4030 lb limit/],
  ]
  it.each(cases)('catches %s', (_, load, message) => expect(problems(load, van).join()).toMatch(message))
  it('lets a mattress rest on a couch', () => expect(problems([put(thing('couch', [84, 40, 34]), [0, 0, 0]), put(thing('twin mattress'), [0, 0, 34])], van)).toEqual([]))
  it('lets a blanket fill a small step', () => expect(problems([put(thing('box', [18, 18, 16]), [0, 0, 0]), put(thing('box', [18, 18, 17]), [18, 0, 0]), put(thing('box', [36, 18, 10]), [0, 0, 17])], van)).toEqual([]))
})

describe('the packer', () => {
  it('finds the 2-truck answer that “biggest first” misses', () => {
    // Each truck takes 10 along its length. Biggest first uses 3 trucks; the best is 2.
    const lane = { id: 'lane', name: 'Lane', inside: [10, 1, 1] as const, payload: 1e6 }
    const sizes = [4, 4, 3, 3, 3, 3]
    const plan = pack(sizes.map((n) => thing('box', [n, 1, 1], { tips: false })), lane)
    expect(plan.trips.length).toBe(2)
    expect(plan.proven).toBe(true)
  })
  it('knows a couch and an armchair can’t share a cargo van', () => {
    const plan = pack([thing('couch', [90, 38, 35]), thing('armchair', [34, 36, 37])], van)
    expect(plan).toMatchObject({ atLeast: 2, proven: true })
  })
  it('bends a queen mattress to stand it up in a van, but not a box spring', () => {
    expect(pack([thing('queen mattress')], van).trips[0][0].piece.size[1]).toBe(56)
    expect(pack([thing('box spring')], van).trips[0][0].piece.size[1]).toBe(60)
  })
  it('gives the same answer every time', () => {
    const load = () => ['couch', 'dresser', 'desk', 'TV', 'box', 'box', 'box'].map((k, i) => thing(k, undefined, { id: String(i) }))
    expect(pack(load(), van, { seed: 4 })).toEqual(pack(load(), van, { seed: 4 }))
  })
  it('handles nothing, and things that can’t go in at all', () => {
    expect(pack([], van)).toMatchObject({ trips: [], proven: true })
    expect(pack([thing('fridge')], van)).toMatchObject({ trips: [], atLeast: Infinity })
  })

  it('never breaks a rule or beats its own limit, over 150 random moves', () => {
    const r = random(99)
    for (let i = 0; i < 150; i++) {
      const v = vehicles[i % vehicles.length]
      const pieces = Array.from({ length: 3 + Math.floor(r() * 25) }, () => {
        const k = catalog[Math.floor(r() * catalog.length)]
        return thing(k.id, k.sizes[Math.floor(r() * 3)])
      }).filter((p) => atLeast([p], v) === 1)
      const plan = pack(pieces, v, { tries: 40, seed: i })
      expect(plan.trips.flat().map((p) => p.piece.id).sort()).toEqual(pieces.map((p) => p.id).sort())
      for (const load of plan.trips) expect(problems(load, v)).toEqual([])
      expect(plan.trips.length).toBeGreaterThanOrEqual(plan.atLeast)
    }
  })
  it('puts what’s underneath and behind in first', () => {
    const [low, high, front] = [put(thing('box'), [0, 0, 0]), put(thing('box'), [0, 0, 16]), put(thing('box'), [18, 0, 0])]
    expect(loadingOrder([front, high, low])).toEqual([low, high, front])
  })
})

describe('the fewest-trips limit', () => {
  it('is never more than a load that really exists', () => {
    // Cut a full van into blocks. They came from one van, so the limit must say 1.
    const r = random(7)
    for (let i = 0; i < 200; i++) {
      let blocks: Size[] = [van.inside]
      for (let cut = 0; cut < 12; cut++) {
        const at = Math.floor(r() * blocks.length), axis = Math.floor(r() * 3), share = 0.15 + r() * 0.7
        const [b] = blocks.splice(at, 1)
        const a = [...b], c = [...b]
        a[axis] = b[axis] * share; c[axis] = b[axis] - a[axis]
        blocks = [...blocks, a as unknown as Size, c as unknown as Size]
      }
      expect(atLeast(blocks.map((s) => thing('box', s, { pounds: 1 })), van)).toBe(1)
    }
  })
})
