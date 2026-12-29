import { describe, expect, it } from 'vitest'
import { headline, judge } from '../src/space/judge.ts'
import { read } from '../src/space/read.ts'
import { vehicle } from '../src/space/vehicles.ts'

const got = (s: string) => read(s).lines.map((l) => `${l.count[0] === l.count[1] ? l.count[0] : l.count.join('-')} ${l.kind}${l.picked === undefined ? '' : ` ${['small', 'usual', 'large'][l.picked]}`}`)

describe('reading words', () => {
  it.each([
    ['a couch, a queen bed and about 20 boxes', ['1 couch', '1 queen mattress', '1 bed frame', '17-23 box']],
    ['Two sofas and a dozen boxes', ['2 couch', '12 box']],
    ['twenty-five boxes and sixteen chairs', ['25 box', '16 dining chair']],
    ['a hundred boxes', ['100 box']],
    ['a full mattress, two full size mattresses and 4 full boxes', ['3 full mattress', '4 box']],
    ['a small fridge and a small desk', ['1 mini fridge', '1 desk small']],
    ['no couch, just 10 boxes and a bed without a mattress', ['10 box', '1 queen mattress', '1 bed frame']],
    ['about a hundred and twenty boxes', ['102-138 box']],
    ['1,000 boxes', ['1000 box']],
    ['a table lamp, a desk lamp and a floor lamp', ['2 table lamp', '1 floor lamp']],
    ['10-15 boxes, a small bookshelf and a huge couch', ['10-15 box', '1 bookshelf small', '1 couch large']],
    ['a 75 inch TV and a 40" tv', ['1 TV large', '1 TV small']],
    ['40 microwave-sized boxes', ['40 box usual']],
    ['my desk, desk chair and 4 dining chairs', ['1 desk', '1 office chair', '4 dining chair']],
    ['king bed frame', ['1 bed frame']],
    ['a few lamps, some boxes', ['3-5 floor lamp', '4-10 box']],
    ['a box, another couch, a box', ['2 box', '1 couch']],
  ])('%s', (s, lines) => expect(got(s)).toEqual(lines))

  it('uses measurements when it gets them, in inches or centimeters', () => {
    expect(read('a sofa 80 x 35 x 33').lines[0]).toMatchObject({ measured: true, sizes: [[80, 35, 33], [80, 35, 33], [80, 35, 33]] })
    expect(read('2 boxes (50 x 40 x 30 cm)').lines[0].sizes[1]).toEqual([19.7, 15.7, 11.8])
    expect(read('a couch 7 x 3 x 3 feet').lines[0].sizes[1]).toEqual([84, 36, 36])
    expect(read('a couch 7’ x 3’ x 2.5’ and a desk').lines[0].sizes[1]).toEqual([84, 36, 30])
    expect(read('a couch 2 x 0.9 x 0.8 m').lines[0].sizes[1]).toEqual([78.7, 35.4, 31.5])
  })
  it('keeps each size with its own thing', () => {
    const sizes = (s: string) => read(s).lines.map((l) => `${l.count[0]} ${l.kind}${l.measured ? ` ${l.sizes[1].join('x')}` : ''}`)
    expect(sizes('25 boxes and a couch 84 x 36 x 34')).toEqual(['25 box', '1 couch 84x36x34'])
    expect(sizes('a filing cabinet & one desk (54x18x32)')).toEqual(['1 filing cabinet', '1 desk 54x18x32'])
    expect(sizes('3 boxes and a kayak 120 x 30 x 14')).toEqual(['3 box'])
    expect(sizes('a desk which is 48 x 24 x 30, and 5 boxes that are 18 x 18 x 16')).toEqual(['1 desk 48x24x30', '5 box 18x18x16'])
  })
  it.each([['a couch in a cargo van', 'van'], ['a couch, 10 ft truck', 'truck10'], ["15' U-Haul truck", 'truck15'], ['20-foot moving truck', 'truck20'], ['a couch', undefined]])('vehicle in “%s”', (s, v) => expect(read(s).vehicle).toBe(v))
  it('says what it doesn’t know instead of guessing', () => {
    expect(read('a kayak, three guitars and my dresser').unknown).toEqual([{ name: 'kayak', count: [1, 1] }, { name: 'guitars', count: [3, 3] }])
  })
  it('fills in a usual home when that’s all it has', () => {
    expect(read('I’m moving out of my one-bedroom').home).toBe('a one-bedroom')
    expect(read('I’m leaving my one-bedroom with a couch').home).toBeUndefined()
  })
  it('gives nothing back for nothing', () => expect(read('How do I pack a truck?')).toMatchObject({ lines: [], unknown: [] }))
})

const ask = (s: string) => { const r = read(s); return judge(r.lines, vehicle(r.vehicle ?? 'van'), { tries: 200 }) }

describe('the answer', () => {
  it('is plain when sizes are exact', () => {
    const v = ask('8 boxes 50 x 30 x 25 cm, van')
    expect(v.versions).toBe(1)
    expect(headline(v)).toBe('Yes. One trip.')
  })
  it('explains a fridge that can’t stand up in a van, and names a truck that works', () => {
    const v = ask('a fridge and 5 boxes in a cargo van')
    expect(headline(v)).toBe('No. The fridge won’t go in.')
    expect(v.tooBig[0].why).toContain('67 in tall')
    expect(v.better?.id).toBe('truck10')
  })
  it('gets less sure when the words are rough, and asks about what matters', () => {
    const v = ask('about 45 boxes in a cargo van')
    expect(v.oneTrip).toBeGreaterThan(0)
    expect(v.oneTrip).toBeLessThan(1)
    expect(v.question?.line).toBe('box')
  })
  it('names two pieces that can never share the van', () => {
    expect(ask('a couch, an armchair and 3 boxes, cargo van').clash).toEqual(['couch', 'armchair'])
    expect(ask('a couch, an armchair and 3 boxes, 10 ft truck').clash).toBeUndefined()
  })
  it('lays a stack of mattresses flat when that takes fewer trips', () => {
    const v = ask('7 queen mattresses 80 x 60 x 8, cargo van')
    expect(headline(v)).toBe('Yes. One trip.')
  })
  it('says what’s too heavy to carry', () => {
    const v = judge([{ ...read('a box 20 x 20 x 20').lines[0], name: 'safe', rules: { pounds: 800 } }], { id: 'own', name: 'Trailer', inside: [90, 50, 50], payload: 500 })
    expect(headline(v)).toBe('No. The safe won’t go in.')
    expect(v.tooBig[0].why).toBe('It weighs 800 lb, and the trailer can only carry 500 lb.')
  })
  it('doesn’t say a flat “no” when it only failed to find a way', () => {
    const v = ask('a couch, a queen bed, a dresser and 20 boxes, cargo van')
    if (!v.plan.proven) expect(headline(v)).not.toMatch(/^No/)
  })
})
