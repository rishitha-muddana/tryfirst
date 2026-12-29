/**
 * The way in for anything that isn’t one of the ready-made examples.
 *
 * An AI model is good at understanding a question and poor at trying out the answer.
 * So it writes the question down as a small world (what there is, what’s limited,
 * what depends on what), and ordinary code tries it.
 */
import { kind } from './space/catalog.ts'
import { headline as spaceHeadline, judge as judgeSpace, type Verdict as SpaceVerdict } from './space/judge.ts'
import { inches, words, type Line } from './space/read.ts'
import type { Size, Vehicle } from './space/types.ts'
import { clock, headline as timeHeadline, judge as judgeTime, road, span, type Sketch, type Task, type Verdict as TimeVerdict } from './time/judge.ts'

export type World =
  | { kind: 'space'; question: string; vehicle: Vehicle; lines: Line[] }
  | { kind: 'time'; question: string; sketch: Sketch }
export type Result = { kind: 'space'; verdict: SpaceVerdict; lines: Line[] } | { kind: 'time'; verdict: TimeVerdict; sketch: Sketch }

/** What an AI model is told. The page copies it, and the tool server sends it. */
export const FORMAT = `Write the question as one JSON object, in one of these two shapes.

1. "space": will it fit? For vans, trunks, closets, suitcases, shelves, storage units.
{
  "kind": "space",
  "question": "Will it all fit in the trunk?",
  "unit": "in",
  "container": { "name": "car trunk", "inside": [40, 38, 18] },
  "things": [
    { "name": "suitcase", "count": 2, "size": [26, 18, 11] },
    { "name": "cooler", "size": { "small": [18, 12, 13], "large": [25, 14, 16] }, "upright": true },
    { "name": "cake", "size": [12, 12, 6], "upright": true, "top": "nothing" }
  ]
}
- "inside" and "size" are [length, width, height]. "unit" is "in", "cm", "ft" or "m".
- If a size isn't known, give a likely "small" and "large" instead of guessing one.
- "upright": it can't be tipped over. "top": what may rest on it: "anything", "light" or "nothing".
- "pounds" for each thing and "limit" for the container are optional. Add "trips": true to the container if it can go more than once, like a van.

2. "time": will it be done in time? For cooking, errands, schedules, chores, events, study plans, anything with steps, waiting, sharing or travel.
{
  "kind": "time",
  "question": "Can four people get ready with one bathroom by 8?",
  "start": "7:00 am",
  "by": "8:00 am",
  "share": { "bathroom": 1 },
  "steps": [
    { "name": "Mom showers", "minutes": [8, 12], "uses": ["bathroom", "Mom"] },
    { "name": "Mom has breakfast", "minutes": 15, "uses": ["Mom"], "after": ["Mom showers"] }
  ]
}
- "minutes" is one number, or [least, most] when it isn't certain.
- "uses": everything a step keeps busy, people included. Leave out people for steps that run on their own, like baking.
- "share": how many steps can use each thing at once. Anything not listed counts as 1.
- "after": names of steps that must be finished first.
- "part" is optional: what a step belongs to, like one dish or one load, so a fix can suggest leaving that out.
- "opens", "closes" and "at" (an exact start time) are optional for each step.
- Add "fresh": true to the whole thing if steps should finish as close to the end as possible, like hot food.
- For travel, give each step a "place", and add "from", "to" and "travel": { "default": [10, 15], "bank > school": 8 } in minutes.

Use only facts from the question. Where something is missing, give a likely range, not one guess. Reply with the JSON only.`

/** The whole request, ready to paste into any AI model. */
export const ask = (question: string) => `Someone wants to test a plan before trusting it. Don't answer their question. Turn it into data, so a program can try it out.\n\nTheir question:\n${question.trim() || '(write your question here)'}\n\n${FORMAT}`

class Wrong extends Error {}
const fail = (why: string): never => { throw new Wrong(why) }
type Json = Record<string, unknown>
const isObject = (x: unknown): x is Json => typeof x === 'object' && x !== null && !Array.isArray(x)
const text = (x: unknown, what: string): string => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 80) : fail(`${what} needs a name.`))
const positive = (x: unknown, what: string): number => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : fail(`${what} has to be a number above 0.`))

function time(x: unknown, what: string): number {
  const m = typeof x === 'string' && x.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i)
  if (x === 'noon') return 720
  if (!m || +m[1] > 24 || +(m[2] ?? 0) > 59) return fail(`${what} has to be a time, like "4:30 pm" or "16:30".`)
  return (m[3] ? (+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0) : +m[1]) * 60 + +(m[2] ?? 0)
}
function minutes(x: unknown, what: string, least = 1): readonly [number, number] {
  const [a, b] = Array.isArray(x) ? x : [x, x]
  if (typeof a !== 'number' || typeof b !== 'number' || !(a >= 0) || !(b >= a) || b > 1440) return fail(`${what} needs its minutes: one number, or [least, most].`)
  return [Math.max(least, Math.round(a)), Math.max(least, Math.round(b))]
}
function size(x: unknown, scale: number, what: string): Size {
  if (!Array.isArray(x) || x.length !== 3) return fail(`${what} needs a size with three numbers: [length, width, height].`)
  return x.map((n) => +(positive(n, `Each number in the size of ${what}`) * scale).toFixed(1)) as unknown as Size
}

function space(o: Json): World {
  if (o.unit !== undefined && !/^(?:in|inch|inches|cm|centimeters?|centimetres?|m|meters?|metres?|ft|foot|feet)$/i.test(`${o.unit}`)) fail('"unit" has to be "in", "cm", "ft" or "m".')
  const scale = inches(o.unit as string | undefined)
  const box = isObject(o.container) ? o.container : fail('It needs a "container" with a name and its inside size.')
  const name = text(box.name, 'The container')
  const vehicle: Vehicle = { id: 'own', name, inside: size(box.inside, scale, `the ${name}`), payload: box.limit === undefined ? Infinity : positive(box.limit, 'The weight limit'), once: box.trips !== true }
  const list = Array.isArray(o.things) && o.things.length ? o.things : fail('It needs a list of "things".')
  const lines = list.map((t: unknown, i: number): Line => {
    if (!isObject(t)) return fail(`Thing ${i + 1} isn’t written correctly.`)
    const called = text(t.name, `Thing ${i + 1}`), k = words.get(called.toLowerCase()) ?? kind('box')
    const count = t.count === undefined ? 1 : Array.isArray(t.count) ? t.count : positive(t.count, `The count of ${called}`)
    const [least, most] = (Array.isArray(count) ? count : [count, count]).map((n) => Math.round(positive(n, `The count of ${called}`)))
    const range = isObject(t.size)
    const small = size(range ? (t.size as Json).small : t.size, scale, `the ${called}`), large = range ? size((t.size as Json).large, scale, `the ${called}`) : small
    const usual = small.map((n, a) => +((n + large[a]) / 2).toFixed(1)) as unknown as Size
    const top = t.top === undefined ? undefined : ['anything', 'light', 'nothing'].includes(t.top as string) ? (t.top as 'anything') : fail(`"top" for the ${called} has to be "anything", "light" or "nothing".`)
    const sides = (s: Size) => s.map(Math.round).join(' × ')
    return {
      id: `${called} ${i}`, kind: k.id, name: called, plural: /s$/.test(called) ? called : `${called}s`, count: [least, Math.max(least, most)], sizes: [small, usual, large], measured: !range,
      rules: { ...(t.upright !== undefined && { tips: !t.upright }), ...(top && { top }), pounds: t.pounds === undefined ? 0 : positive(t.pounds, `The weight of ${called}`) },
      tell: [`Near ${sides(small)} in`, `Near ${sides(usual)} in`, `Near ${sides(large)} in`],
    }
  })
  if (lines.reduce((n, l) => n + l.count[1], 0) > 150) fail('That’s more than 150 things, which is more than it can try.')
  return { kind: 'space', question: typeof o.question === 'string' ? o.question : `Will it all fit in the ${name}?`, vehicle, lines }
}

function day(o: Json): World {
  const list = Array.isArray(o.steps) && o.steps.length ? o.steps : fail('It needs a list of "steps".')
  if (list.length > 40) fail('That’s more than 40 steps, which is more than it can try.')
  const raw = list.map((t: unknown, i: number) => (isObject(t) ? t : fail(`Step ${i + 1} isn’t written correctly.`)))
  const names = raw.map((t, i) => text(t.name, `Step ${i + 1}`))
  const twice = names.find((n, i) => names.indexOf(n) !== i)
  if (twice) fail(`Two steps are called “${twice}”. Each needs its own name.`)
  const start = time(o.start ?? '9:00 am', '"start"')
  // A time earlier than the start means the next day.
  const later = (m: number) => (m < start ? m + 1440 : m)
  const by = o.by === undefined || o.by === null ? undefined : time(o.by, '"by"')
  const until = by === undefined ? undefined : by <= start ? by + 1440 : by
  const share = isObject(o.share) ? o.share : {}, room: Record<string, number> = {}
  for (const [thing, n] of Object.entries(share)) room[thing] = Math.round(positive(n, `“${thing}” in "share"`))
  const travels = raw.some((t) => t.place !== undefined)
  const from = o.from === undefined ? undefined : text(o.from, '"from"'), to = o.to === undefined ? undefined : text(o.to, '"to"')
  const tasks = raw.map((t, i): Task => {
    const strings = (x: unknown, what: string): string[] => (x === undefined ? [] : Array.isArray(x) && x.every((s) => typeof s === 'string') ? (x as string[]) : fail(`${what} for “${names[i]}” has to be a list of names.`))
    const after = strings(t.after, '"after"'), uses = [...new Set(strings(t.uses, '"uses"'))]
    for (const a of after) if (!names.includes(a)) fail(`“${names[i]}” comes after “${a}”, but there’s no step called that.`)
    for (const u of uses) room[u] ??= 1
    const opens = t.opens === undefined ? undefined : time(t.opens, '"opens"'), closes = t.closes === undefined ? undefined : later(time(t.closes, '"closes"'))
    // Starting at 10 pm, a shop that opens at 6 am opens tomorrow. One that opened at 6 pm is open now.
    const tomorrow = opens !== undefined && opens < start && (closes ?? (until !== undefined && until > 1440 && start >= 720 ? until : 0)) > opens + 1440
    const place = t.place !== undefined ? text(t.place, `The place for “${names[i]}”`) : undefined
    return {
      id: names[i], name: names[i], part: typeof t.part === 'string' ? t.part : names[i], minutes: minutes(t.minutes, `“${names[i]}”`), uses, after, place,
      opens: tomorrow ? opens + 1440 : opens, closes, fixed: t.at === undefined ? undefined : later(time(t.at, '"at"')),
    }
  })
  const seen = new Set<string>(), open = new Set<string>()
  const visit = (id: string) => {
    if (seen.has(id)) return
    if (open.has(id)) fail(`“${id}” ends up waiting for itself. Check the "after" lists.`)
    open.add(id); tasks.find((t) => t.id === id)!.after.forEach(visit); open.delete(id); seen.add(id)
  }
  names.forEach(visit)
  const travel = isObject(o.travel) ? o.travel : {}
  const roads = Object.fromEntries(Object.entries(travel).filter(([k]) => k !== 'default').map(([k, v]) => {
    const ends = k.split('>').map((s) => s.trim())
    if (ends.length !== 2) fail(`“${k}” in "travel" has to be two places, like "bank > school".`)
    return [road(ends[0], ends[1]), minutes(v, `The trip ${k}`, 0)]
  }))
  return {
    kind: 'time', question: typeof o.question === 'string' ? o.question : 'Will it be done in time?',
    sketch: { start, by: until, room, limits: Object.keys(share), tasks, from: travels ? from : undefined, to: travels ? to : undefined, between: travel.default === undefined ? [10, 15] : minutes(travel.default, 'The usual trip', 0), ...(travels && { roads }), ...(o.fresh === true && { fresh: true }) },
  }
}

/** Reads what an AI model sent back. Text around the JSON is fine. The errors are written for people. */
export function parse(input: unknown): World {
  let o = input
  if (typeof o === 'string') {
    const from = o.indexOf('{'), to = o.lastIndexOf('}')
    if (from < 0 || to < from) throw new Error('There’s no JSON in that. Paste everything the AI model sent back, from the first { to the last }.')
    try { o = JSON.parse(o.slice(from, to + 1)) } catch { throw new Error('That JSON is cut off or has a mistake in it. Ask the AI model to send it again.') }
  }
  if (!isObject(o)) throw new Error('It has to be one JSON object.')
  if (o.kind === 'space') return space(o)
  if (o.kind === 'time') return day(o)
  throw new Error('It has to say "kind": "space" or "kind": "time".')
}

export function tryIt(world: World): Result {
  return world.kind === 'space'
    ? { kind: 'space', verdict: judgeSpace(world.lines, world.vehicle), lines: world.lines }
    : { kind: 'time', verdict: judgeTime(world.sketch), sketch: world.sketch }
}

/** The result in plain words, for a terminal or for an AI model to pass on. */
export function report(r: Result): string {
  const out: string[] = []
  const n = (x: number) => x.toLocaleString('en-US')
  if (r.kind === 'space') {
    const v = r.verdict
    out.push(`Tested answer: ${spaceHeadline(v)}`)
    for (const t of v.tooBig) out.push(`${t.name}: ${t.why}`)
    if (v.clash) out.push(`The ${v.clash[0]} and the ${v.clash[1]} can’t go in together in any position.`)
    if (v.versions > 1) out.push(`It all went in at once in ${v.byTrips[1] ?? 0} of ${v.versions} likely versions of the sizes.`)
    if (v.better) out.push(`A ${v.better.name.toLowerCase()} takes it all at once.`)
    if (v.plan.trips.length) {
      out.push(`${v.plan.proven ? (v.vehicle.once && v.plan.trips.length > 1 ? 'It can’t all go in, however it’s packed.' : 'This can’t be beaten.') : 'This is the best found. A cleverer way may exist.'} ${n(v.tried)} ways of loading tried.`)
      const loads = v.vehicle.once && v.plan.trips.length > 1 ? [v.plan.trips[0], v.plan.trips.slice(1).flat()] : v.plan.trips
      loads.forEach((t, i) => out.push(`${loads.length === 1 ? 'Load in this order' : v.vehicle.once ? (i ? 'Left behind' : 'The most that fits, in this order') : `Trip ${i + 1}`}: ${t.map((p) => p.piece.name).join(', ')}`))
    }
    if (v.question) out.push(`What it depends on most: ${v.question.ask} (${v.question.answers.join(' / ')})`)
  } else {
    const v = r.verdict
    out.push(`Tested answer: ${timeHeadline(v)}`)
    if (v.why) out.push(v.why)
    if (v.versions > 1 && v.day.by !== undefined) out.push(`It was done in time in ${v.made} of ${v.versions} likely versions of the timings.`)
    if (v.latest !== undefined && v.latest > v.day.start) out.push(`You could start as late as ${clock(v.latest)} with these timings.`)
    for (const f of v.fixes) out.push(`It works if you ${f.text}. Done by ${clock(f.finish)}.`)
    if (v.plan.slots.length) {
      out.push(`${v.plan.proven ? 'No order finishes sooner.' : 'This is the best found. A quicker order may exist.'} ${n(v.tried)} plans tried.`)
      out.push('The plan:', ...v.plan.slots.map((s) => `  ${clock(s.start).padStart(8)}  ${s.step.name} (${span(s.step.minutes)})`))
    }
    if (v.question) out.push(`What it depends on most: ${v.question.ask} (${v.question.answers.join(' / ')} minutes)`)
  }
  return out.join('\n')
}
