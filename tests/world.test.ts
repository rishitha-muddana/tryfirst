import { readdirSync, readFileSync } from 'node:fs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { describe, expect, it } from 'vitest'
import cases from '../bench/days/cases.json'
import { clock, pin } from '../src/time/judge.ts'
import { plan } from '../src/time/plan.ts'
import { ask, FORMAT, parse, report, tryIt } from '../src/world.ts'

const file = (name: string) => JSON.parse(readFileSync(`examples/${name}.json`, 'utf8'))
const text = (name: string) => report(tryIt(parse(file(name))))

describe('a question written as data', () => {
  it('reads every example that ships with the project', () => {
    for (const f of readdirSync('examples')) expect(report(tryIt(parse(readFileSync(`examples/${f}`, 'utf8'))))).toMatch(/^Tested answer: /)
  })
  it('reads the examples it gives to AI models', () => {
    const shown = FORMAT.match(/^\{\n[\s\S]*?\n\}/gm)!
    expect(shown.map((s) => parse(s).kind)).toEqual(['space', 'time'])
  })
  it('answers the laundry one, with changes that would work', () => expect(text('laundry-night')).toMatch(/No\. 9:16 pm at the soonest[\s\S]*second dryer/))
  it('asks about the stroller when packing the car', () => expect(text('car-trunk')).toMatch(/What is the stroller like\?/))
  it('puts the question into what gets copied', () => expect(ask('Will it work?')).toContain('Will it work?'))
  it('finds the JSON in a chatty reply', () => expect(parse(`Sure! Here you go:\n\`\`\`json\n${JSON.stringify(file('one-bathroom'))}\n\`\`\`\nHope that helps.`).kind).toBe('time'))
  it('reads feet', () => {
    const w = parse({ kind: 'space', unit: 'ft', container: { name: 'unit', inside: [10, 5, 8] }, things: [{ name: 'crate', size: [2, 2, 2] }] })
    expect(w.kind === 'space' && [w.vehicle.inside, w.lines[0].sizes[1]]).toEqual([[120, 60, 96], [24, 24, 24]])
  })
  it('reads centimeters', () => {
    const w = parse({ kind: 'space', unit: 'cm', container: { name: 'box', inside: [254, 254, 254] }, things: [{ name: 'cube', size: [25.4, 25.4, 25.4] }] })
    expect(w.kind === 'space' && [w.vehicle.inside, w.lines[0].sizes[1]]).toEqual([[100, 100, 100], [10, 10, 10]])
  })
  it('waits for a shop that opens the next morning', () => {
    const night = (step: object) => { const r = tryIt(parse({ kind: 'time', start: '10:00 pm', by: '9:00 am', steps: [{ name: 'Sleep', minutes: 420, uses: ['me'] }, { name: 'Bakery', minutes: 20, uses: ['me'], ...step }] })); return r.kind === 'time' && clock(r.verdict.plan.finish) }
    expect(night({ opens: '6:00 am', closes: '6:00 pm' })).toBe('6:20 am')
    expect(night({ opens: '6:00 am' })).toBe('6:20 am')
    // A place that opened at 6 this evening and closes at 2 has to come before the sleep.
    expect(night({ opens: '6:00 pm', closes: '2:00 am' })).toBe('5:20 am')
  })
  it('packs a single-fill space as full as it can, and says what’s left behind', () => {
    const w = { kind: 'space', container: { name: 'crate', inside: [10, 10, 10] }, things: [{ name: 'slab', size: [10, 10, 9] }, { name: 'tile', count: 2, size: [10, 10, 1] }] }
    expect(report(tryIt(parse(w)))).toMatch(/No\. It won’t all fit\.[\s\S]*The most that fits, in this order: .*slab.*\nLeft behind: tile/)
  })
  const wrong: [string, unknown, RegExp][] = [
    ['no JSON at all', 'I can’t do that.', /no JSON in that/],
    ['half a reply', '{"kind": "time", "steps": [}', /cut off or has a mistake/],
    ['an unknown kind', { kind: 'money' }, /"space" or "kind": "time"/],
    ['a step that waits for itself', { kind: 'time', steps: [{ name: 'A', minutes: 5, after: ['B'] }, { name: 'B', minutes: 5, after: ['A'] }] }, /waiting for itself/],
    ['a step that waits for nothing real', { kind: 'time', steps: [{ name: 'A', minutes: 5, after: ['Z'] }] }, /no step called that/],
    ['two steps with one name', { kind: 'time', steps: [{ name: 'A', minutes: 5 }, { name: 'A', minutes: 5 }] }, /Two steps are called/],
    ['a time that isn’t one', { kind: 'time', start: 'soon', steps: [{ name: 'A', minutes: 5 }] }, /has to be a time/],
    ['a size with a side missing', { kind: 'space', container: { name: 'bag', inside: [1, 2] }, things: [] }, /three numbers/],
    ['a unit it doesn’t know', { kind: 'space', unit: 'yards', container: { name: 'bag', inside: [1, 2, 3] }, things: [{ name: 'dot', size: [1, 1, 1] }] }, /"unit"/],
    ['a size of nothing', { kind: 'space', container: { name: 'bag', inside: [9, 9, 9] }, things: [{ name: 'dot', size: [0, 1, 1] }] }, /above 0/],
  ]
  it.each(wrong)('explains %s', (_, input, why) => expect(() => parse(input)).toThrow(why))
})

it('keeps the errands example the same as question 38 of the benchmark', () => {
  const mine = parse(file('five-stops')), theirs = cases[37].sketch
  if (mine.kind !== 'time') throw new Error('It should be about time.')
  expect([mine.sketch.start, mine.sketch.by, mine.sketch.roads]).toEqual([theirs.start, theirs.by, theirs.roads])
  expect(clock(plan(pin(mine.sketch)).finish)).toBe('4:20 pm')
})

it('can be called by an AI app', async () => {
  const app = new Client({ name: 'test', version: '1.0.0' })
  await app.connect(new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', 'scripts/mcp.ts'] }))
  try {
    expect((await app.listTools()).tools.map((t) => t.name)).toEqual(['try_first'])
    const said = (r: unknown) => (r as { content: { text: string }[] }).content[0].text
    expect(said(await app.callTool({ name: 'try_first', arguments: { world: file('laundry-night') } }))).toContain('No. 9:16 pm at the soonest.')
    const bad = await app.callTool({ name: 'try_first', arguments: { world: { kind: 'time', steps: [] } } })
    expect(bad.isError).toBe(true); expect(said(bad)).toBe('It needs a list of "steps".')
  } finally { await app.close() }
})
