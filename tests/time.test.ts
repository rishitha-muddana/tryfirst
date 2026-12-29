import { describe, expect, it } from 'vitest'
import { random } from '../src/random.ts'
import { soonest } from '../src/time/bound.ts'
import { problems } from '../src/time/check.ts'
import { clock, headline, judge, pin, road, type Sketch } from '../src/time/judge.ts'
import { plan } from '../src/time/plan.ts'
import { read } from '../src/time/read.ts'
import type { Day, Slot, Step } from '../src/time/types.ts'

const step = (id: string, minutes: number, uses: string[] = [], extra: Partial<Step> = {}): Step => ({ id, name: id, part: id, minutes, uses, after: [], ...extra })
const day = (steps: Step[], extra: Partial<Day> = {}): Day => ({ start: 0, room: { oven: 1, you: 1 }, steps, travel: (a, b) => (a === b ? 0 : 5), ...extra })
const at = (s: Step, start: number, minutes = s.minutes): Slot => ({ step: s, start, end: start + minutes })

describe('the checker', () => {
  const a = step('A', 10, ['oven']), b = step('B', 10, ['oven']), c = step('C', 5, ['you'], { after: ['A'] })
  const shop = step('Shop', 10, ['you'], { place: 'shop', closes: 30 }), bank = step('Bank', 10, ['you'], { place: 'bank' }), school = step('School', 5, ['you'], { place: 'school', fixed: 20 })
  it('accepts a sound plan', () => expect(problems([at(a, 0), at(b, 10), at(c, 10)], day([a, b, c]), 20)).toEqual([]))
  const cases: [string, Slot[], Day, RegExp][] = [
    ['two dishes in one oven', [at(a, 0), at(b, 5)], day([a, b]), /room for 1/],
    ['a step before the one it waits for', [at(a, 0), at(c, 4)], day([a, c]), /before A is done/],
    ['a step cut short', [at(a, 0, 6)], day([a]), /6 minutes, not 10/],
    ['a forgotten step', [at(a, 0)], day([a, b]), /B was left out/],
    ['a start before the start', [at(a, 0)], day([a], { start: 5 }), /starts before 0:05/],
    ['a shop that has closed', [at(shop, 25)], day([shop]), /closing time/],
    ['a missed appointment', [at(school, 25)], day([school]), /has to be at 0:20/],
    ['a van in two places at once', [at(shop, 0), at(bank, 12)], day([shop, bank]), /no time to get to bank/],
    ['leaving before the start', [at(shop, 2)], day([shop], { from: 'home' }), /no time to get to shop/],
  ]
  it.each(cases)('rejects %s', (_, slots, d, why) => expect(problems(slots, d).join()).toMatch(why))
  it('rejects a finish that forgets the drive home', () => expect(problems([at(bank, 5)], day([bank], { from: 'home', to: 'home' }), 15).join()).toMatch(/done at/))
})

/** Tries every possible start for every step, so it can’t miss a faster plan. */
function faster(d: Day, finish: number): boolean {
  const slots: Slot[] = []
  const go = (i: number): boolean => {
    if (i === d.steps.length) return !problems(slots, d).length && Math.max(...slots.map((s) => s.end + (s.step.place && d.to ? d.travel(s.step.place, d.to) : 0))) < finish
    for (let t = d.start; t + d.steps[i].minutes < finish; t++) {
      slots.push(at(d.steps[i], t))
      if (go(i + 1)) return true
      slots.pop()
    }
    return false
  }
  return go(0)
}

describe('the planner', () => {
  it('is never beaten when it says it can’t be', () => {
    const r = random(5)
    let proven = 0
    for (let n = 0; n < 120; n++) {
      const travels = n % 2 === 1
      const steps = Array.from({ length: 4 }, (_, i) => step(`s${i}`, 1 + Math.floor(r() * 3), travels ? ['you'] : [['oven'], ['you'], ['oven', 'you'], []][Math.floor(r() * 4)], {
        after: i && r() < 0.4 ? [`s${Math.floor(r() * i)}`] : [], ...(travels && { place: `p${i}`, ...(r() < 0.3 && { closes: 6 + Math.floor(r() * 10) }) }),
      }))
      const roads = new Map<string, number>()
      const d = day(steps, travels ? { from: 'home', to: 'home', travel: (a, b) => { const k = [a, b].sort().join(); if (a === b) return 0; if (!roads.has(k)) roads.set(k, 1 + Math.floor(r() * 2)); return roads.get(k)! } } : {})
      const p = plan(d, { seed: n })
      expect(p.proven).toBe(true)
      proven++
      if (p.finish === Infinity) expect(faster(d, 24)).toBe(false)
      else { expect(problems(p.slots, d, p.finish)).toEqual([]); expect(faster(d, p.finish)).toBe(false); expect(soonest(d).at).toBeLessThanOrEqual(p.finish) }
    }
    expect(proven).toBe(120)
  })
  it('gives the same plan every time', () => {
    const d = pin(read('Roast chicken, mashed potatoes, stuffing and a pie, one oven, start at 4, ready by 7')!.sketch)
    expect(plan(d)).toEqual(plan(d))
  })
  it('has the food ready close to when it’s eaten', () => {
    const p = plan(pin(read('Roast chicken and green beans, start at 4, ready by 7')!.sketch))
    expect(p.slots.find((s) => s.step.name === 'Cook the green beans')!.end).toBe(p.finish)
  })
})

describe('reading words', () => {
  const sketch = (s: string) => read(s)!.sketch
  it('finds the times', () => {
    const s = sketch('Roast chicken and a salad. I start at 4:30, dinner at 7.')
    expect([s.start, s.by]).toEqual([990, 1140])
    const e = sketch('Bank and post office. I leave at noon and need to be back by 1:30')
    expect([e.start, e.by]).toEqual([720, 810])
  })
  it('knows a stop’s own times from the start and the finish', () => {
    const e = sketch('Bank (closes at 4), pick up the kids at 3:15 and be home by 5. I leave at 1:30.')
    expect([e.start, e.by]).toEqual([810, 1020])
    expect(e.tasks.map((t) => [t.id, t.closes, t.fixed])).toEqual([['bank', 960, undefined], ['school', undefined, 915]])
  })
  it('takes a closing time without am or pm to be in the evening', () => {
    const e = sketch('Bank, pharmacy (closes at 9) and groceries. Leave at 3, home by 8')
    expect(e.tasks.map((t) => t.closes)).toEqual([1020, 1260, 1320])
    expect(headline(judge(e))).toMatch(/^Yes/)
  })
  it('takes an appointment to be after you leave', () => {
    expect(sketch('Haircut at 7, groceries. Leave at 5, home by 9').tasks[0].fixed).toBe(1140)
    expect(sketch('Dentist at 8, bank. Leave at 7:30, back by 11').tasks[0].fixed).toBe(480)
  })
  it('knows people from hours', () => {
    const s = sketch('Roast chicken and salad for 6, start at 4, ready by 7')
    expect([s.start, s.by]).toEqual([960, 1140])
    expect(sketch('Dinner for 7:30, lasagna, start at 5').by).toBe(1170)
    expect(sketch('Lasagna ready for 7, start at 5').by).toBe(1140)
  })
  it('starts a long roast in the morning, not at night', () => {
    const s = sketch('Turkey, stuffing and rolls. Start at 9, ready by 3')
    expect([s.start, s.by]).toEqual([540, 900])
  })
  it('counts half hours', () => {
    const long = (s: string) => { const o = sketch(s); return o.by! - o.start }
    expect(['Steak in an hour and a half', 'Steak in half an hour', 'Steak, I have 2 and a half hours', 'Steak in 1 hour and 15 minutes'].map(long)).toEqual([90, 30, 150, 75])
  })
  it('plans every pie', () => {
    const parts = (s: string) => [...new Set(sketch(s).tasks.map((t) => t.part))]
    expect(parts('A pumpkin pie and an apple pie, ready by 7')).toEqual(['pumpkin pie', 'apple pie'])
    expect(parts('Two pies and a salad, ready by 7')).toEqual(['pie 1', 'pie 2', 'salad'])
    expect(parts('An apple pie by 7. Will the pie be ready?')).toEqual(['apple pie'])
  })
  it('counts ovens and helpers', () => expect(sketch('Turkey and stuffing, two ovens, and my sister is helping').room).toMatchObject({ oven: 2, you: 2 }))
  it('keeps the name a dish was given', () => expect(sketch('A pumpkin pie and jollof rice').tasks.map((t) => t.part)).toEqual(['pumpkin pie', 'pumpkin pie', 'pumpkin pie', 'rice']))
  it('says what it has no timings for', () => expect(read('Salmon, moi moi and a salad, ready by 7')!.unknown).toEqual(['moi moi']))
  it('knows picking up a cake from baking one', () => {
    expect(read('Pick up a cake. Leave at 2, back by 3')).toMatchObject({ about: 'errands', sketch: { tasks: [{ id: 'bakery' }] } })
    expect(read('Bake a cake, start at 2, ready by 5')!.about).toBe('dinner')
  })
  it('leaves other questions alone', () => expect(read('Can I learn the guitar?')).toBeUndefined())
  it('writes times the way people do', () => expect([0, 720, 990, 1439].map(clock)).toEqual(['12:00 am', 'noon', '4:30 pm', '11:59 pm']))
})

describe('driving', () => {
  it('goes another way when the direct road is slower', () => {
    const s = { start: 540, by: 840, room: { you: 1 }, limits: [], from: 'home', to: 'home', between: [10, 10], roads: { 'airport > home': [60, 60], 'airport > hotel': [10, 10], 'home > hotel': [20, 20] }, tasks: ['airport', 'hotel'].map((id) => ({ id, name: id, part: id, place: id, minutes: [10, 10], uses: ['you'], after: [] })) } as unknown as Sketch
    const p = plan(pin(s))
    expect(clock(p.finish)).toBe('10:20 am') // home, hotel, airport and back past the hotel: 20 + 10 + 10 + 10 + 30
  })
  it('never trips over uneven roads', () => {
    const r = random(3)
    for (let i = 0; i < 60; i++) {
      const ids = ['a', 'b', 'c', 'd'], all = ['home', ...ids]
      const roads = Object.fromEntries(all.flatMap((a, k) => all.slice(k + 1).map((b) => { const n = 1 + Math.floor(r() * 60); return [road(a, b), [n, n]] })))
      const s = { start: 0, room: { you: 1 }, limits: [], from: 'home', to: 'home', between: [10, 10], roads, tasks: ids.map((id) => ({ id, name: id, part: id, place: id, minutes: [1, 3], uses: ['you'], after: [] })) } as unknown as Sketch
      expect(() => plan(pin(s))).not.toThrow()
    }
  })
})

describe('the verdict', () => {
  const v = judge(read('Roast chicken, mashed potatoes, stuffing, green beans and an apple pie. One oven. I start at 4. Ready by 7?')!.sketch)
  it('says no, and why', () => { expect(headline(v)).toBe('No. 7:16 pm at the soonest.'); expect(v.why).toMatch(/^The oven is needed for/) })
  it('only suggests changes that work', () => {
    expect(v.fixes.map((f) => f.kind)).toEqual(['earlier', 'more', 'skip'])
    for (const f of v.fixes) expect(plan(pin(f.sketch)).finish).toBeLessThanOrEqual(1140)
  })
  it('sounds less sure when the timings are loose', () => {
    const s = read('Lasagna, garlic bread, salad and brownies. Start at 4:30, eat at 6:30.')!.sketch, loose = judge(s)
    expect(loose.made).toBeGreaterThan(0); expect(loose.made).toBeLessThan(60)
    expect(headline(loose)).toMatch(/Probably|Only if/)
    expect(loose.question).toBeDefined()
  })
})
