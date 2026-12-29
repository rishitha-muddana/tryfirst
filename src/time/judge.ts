import { random } from '../random.ts'
import { soonest } from './bound.ts'
import { plan } from './plan.ts'
import type { Day, Plan } from './types.ts'

/** A step whose length is only roughly known. */
export interface Task {
  id: string
  name: string
  part: string
  /** The least and the most it’s likely to take. Equal when you’re sure. */
  minutes: readonly [number, number]
  uses: readonly string[]
  after: readonly string[]
  place?: string
  opens?: number
  closes?: number
  fixed?: number
}

/** A day as someone would describe it, before anything is pinned down. */
export interface Sketch {
  start: number
  by?: number
  room: Record<string, number>
  /** The shared things worth showing and changing, out of everything in `room`. */
  limits: string[]
  tasks: Task[]
  from?: string
  to?: string
  /** Minutes between any two places, unless `roads` says otherwise. */
  between: readonly [number, number]
  /** Minutes between two particular places, keyed by `road(a, b)`. */
  roads?: Record<string, readonly [number, number]>
  /** Finish things close to the end, like food that’s best hot. */
  fresh?: boolean
}

export const road = (a: string, b: string) => [a, b].sort().join(' > ')

const between = ([lo, hi]: readonly [number, number], t: number) => Math.round(lo + (hi - lo) * t)

/** One exact version of the day. `length` and `drive` say where in each range to be, from 0 to 1. */
export function pin(s: Sketch, length: (t: Task) => number = () => 0.5, drive: (road: string) => number = () => 0.5): Day {
  const legs = new Map<string, number>()
  const places = [...new Set([s.from, s.to, ...s.tasks.map((t) => t.place)].filter((p) => p !== undefined))]
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) legs.set(road(a, b), between(s.roads?.[road(a, b)] ?? s.between, drive(road(a, b))))
  const travel = (a: string, b: string) => (a === b ? 0 : legs.get(road(a, b))!)
  // When the direct road is the slow one, people drive another way.
  for (const via of places) for (const a of places) for (const b of places) if (a !== b && travel(a, via) + travel(via, b) < travel(a, b)) legs.set(road(a, b), travel(a, via) + travel(via, b))
  return {
    start: s.start, by: s.by, room: s.room, from: s.from, to: s.to, fresh: s.fresh,
    steps: s.tasks.map(({ minutes, ...t }) => ({ ...t, minutes: Math.max(1, between(minutes, length({ ...t, minutes }))) })),
    travel,
  }
}

export interface Fix {
  kind: 'earlier' | 'more' | 'skip'
  /** Finishes “It works if you …”. */
  text: string
  sketch: Sketch
  finish: number
}

export interface Question {
  task: string
  ask: string
  /** Least, usual and most, in minutes. */
  answers: readonly [number, number, number]
}

export interface Verdict {
  plan: Plan
  day: Day
  /** How many versions of the timings were tried. */
  versions: number
  /** How many of them were done in time. All of them, when there’s no deadline. */
  made: number
  /** When each version finished, soonest first. */
  finishes: number[]
  /** Why it can’t be done in time, when that can be said in a sentence. */
  why?: string
  /** The latest start that still works, with these timings. */
  latest?: number
  fixes: Fix[]
  question?: Question
  tried: number
}

export const VERSIONS = 60

export const clock = (m: number) => {
  const n = ((Math.round(m) % 1440) + 1440) % 1440, h = Math.floor(n / 60)
  if (n === 720) return 'noon'
  return `${h % 12 || 12}:${String(n % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
export const span = (m: number) => {
  const h = Math.floor(m / 60), n = Math.round(m % 60)
  return [h && `${h} hour${h > 1 ? 's' : ''}`, (n || !h) && `${n} minute${n === 1 ? '' : 's'}`].filter(Boolean).join(' ')
}
const people = (thing: string) => thing === 'you'
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)

export interface Options {
  seed?: number
  effort?: number
  onPlan?: (plan: Plan, day: Day) => void
  onVersion?: (done: number, tried: number) => void
}

/** Small changes that would make it work, tried before they’re suggested. */
function fixesFor(s: Sketch, finish: number, slack: number, seed: number): { fixes: Fix[]; tried: number } {
  // Leave the same room for a slow day that the versions showed is needed.
  const by = s.by! - slack, fixes: Fix[] = []
  let tried = 0
  const attempt = (sketch: Sketch) => { const p = plan(pin(sketch), { seed, effort: 4000 }); tried += p.tried; return p.finish }
  for (const [thing, n] of Object.entries(s.room)) {
    if (s.tasks.some((t) => t.place)) break
    if (s.tasks.filter((t) => t.uses.includes(thing)).length <= n) continue
    const sketch = { ...s, room: { ...s.room, [thing]: n + 1 } }, f = attempt(sketch)
    if (f <= by) fixes.push({ kind: 'more', text: people(thing) ? (n > 1 ? 'have one more person helping' : 'have someone to help you') : `have ${n === 1 ? 'a second' : 'one more'} ${thing}`, sketch, finish: f })
  }
  const parts = [...new Set(s.tasks.map((t) => t.part))]
  // Only whole dishes, stops or loads can be left out, not one step from the middle.
  if (parts.length > 1 && (parts.length < s.tasks.length || s.tasks.some((t) => t.place))) {
    const without = parts.map((part) => {
      const gone = new Set(s.tasks.filter((t) => t.part === part).map((t) => t.id))
      const sketch = { ...s, tasks: s.tasks.filter((t) => !gone.has(t.id)).map((t) => ({ ...t, after: t.after.filter((a) => !gone.has(a)) })) }
      return { part, sketch, f: attempt(sketch) }
    }).filter((o) => o.f <= by)
    // Any of these is enough, so give up the smallest. People name the main thing first, so that goes last.
    const work = (part: string) => (part === parts[0] ? 1e6 : 0) + s.tasks.filter((t) => t.part === part).reduce((n, t) => n + t.minutes[1], 0)
    const least = without.sort((a, b) => work(a.part) - work(b.part))[0]
    if (least) fixes.push({ kind: 'skip', text: `leave out the ${least.part}`, sketch: least.sketch, finish: least.f })
  }
  for (let earlier = finish === Infinity ? 15 : Math.max(5, Math.ceil((finish - by) / 5) * 5); earlier <= 240 && s.start - earlier >= 0; earlier += 15) {
    const sketch = { ...s, start: s.start - earlier }, f = attempt(sketch)
    if (f <= by) { fixes.unshift({ kind: 'earlier', text: `start at ${clock(sketch.start)}`, sketch, finish: f }); break }
  }
  return { fixes, tried }
}

function reason(day: Day, p: Plan): string | undefined {
  if (day.by === undefined || p.finish <= day.by) return
  const { at, reason: r } = soonest(day)
  const room = day.by - day.start
  if (at > day.by && r?.kind === 'shared') {
    const n = day.room[r.what], each = n > 1 ? r.minutes / n : r.minutes
    const busy = people(r.what) ? (n > 1 ? `Each of you would be busy for ${span(each)}` : `You’d be busy for ${span(each)}`) : `The ${r.what} is needed for ${span(each)}`
    return each > room ? `${busy}, and there’s only ${span(room)}.` : `${busy} out of ${span(room)}, with other steps before and after.`
  }
  if (at > day.by && r) return `The ${r.what} alone takes ${span(r.minutes)} from start to finish, and there’s only ${span(room)}.`
  if (p.finish === Infinity) return p.proven ? 'Every order was ruled out. Something is always closed or missed.' : 'No order that worked turned up.'
}

/**
 * Answers “will it be done in time?” and works out how much to trust the answer.
 * It’s the same idea as the van: plan it, check it, then try 60 likely versions.
 */
export function judge(sketch: Sketch, { seed = 1, effort = 60_000, onPlan, onVersion }: Options = {}): Verdict {
  const day = pin(sketch)
  const p = plan(day, { seed, effort })
  let tried = p.tried
  onPlan?.(p, day)
  const by = sketch.by ?? Infinity
  const unsure = sketch.tasks.filter((t) => t.minutes[0] !== t.minutes[1])
  const places = [...new Set([sketch.from, sketch.to, ...sketch.tasks.map((t) => t.place)].filter((p) => p !== undefined))]
  const drives = sketch.tasks.some((t) => t.place) ? places.flatMap((a, i) => places.slice(i + 1).map((b) => sketch.roads?.[road(a, b)] ?? sketch.between)) : []
  const loose = unsure.length > 0 || drives.some(([lo, hi]) => lo !== hi)
  const versions = loose ? VERSIONS : 1
  const seen: { finish: number; at: Map<string, number> }[] = []
  if (!loose) seen.push({ finish: p.finish, at: new Map() })
  else {
    const r = random(seed + 7)
    for (let i = 0; i < versions; i++) {
      // Two draws averaged: near the middle most of the time, now and then an extreme.
      const at = new Map(sketch.tasks.map((t) => [t.id, (r() + r()) / 2]))
      const v = plan(pin(sketch, (t) => at.get(t.id)!, () => (r() + r()) / 2), { seed: seed + i, tries: 30, effort: Math.ceil(effort / 40) })
      tried += v.tried
      seen.push({ finish: v.finish, at })
      onVersion?.(i + 1, tried)
    }
  }
  const made = seen.filter((s) => s.finish <= by).length

  let question: Question | undefined
  if (made && made < versions) {
    const late = seen.map((s) => (s.finish === Infinity ? by + 240 : s.finish))
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
    const ml = mean(late)
    const doubts = unsure.map((t) => {
      const xs = seen.map((s) => s.at.get(t.id)!), mx = mean(xs)
      const top = xs.reduce((n, x, i) => n + (x - mx) * (late[i] - ml), 0)
      const bottom = Math.sqrt(xs.reduce((n, x) => n + (x - mx) ** 2, 0) * late.reduce((n, l) => n + (l - ml) ** 2, 0))
      return { t, r: bottom ? top / bottom : 0 }
    }).sort((a, b) => b.r - a.r)
    if (doubts[0]?.r > 0.2) {
      const { t } = doubts[0], [lo, hi] = t.minutes
      question = { task: t.id, ask: `How long will this take: “${t.name}”?`, answers: [lo, Math.round((lo + hi) / 2), hi] }
    }
  }
  const finishes = seen.map((s) => s.finish).sort((a, b) => a - b), slow = finishes[Math.floor((versions - 1) * 0.9)]
  const slack = Number.isFinite(slow) && Number.isFinite(p.finish) ? Math.max(0, slow - p.finish) : 0
  const helped = made < versions * 0.85 && sketch.by !== undefined ? fixesFor(sketch, p.finish, slack, seed) : { fixes: [], tried: 0 }
  const plain = !sketch.tasks.some((t) => t.opens !== undefined || t.closes !== undefined || t.fixed !== undefined)
  return {
    plan: p, day, versions, made, finishes, why: reason(day, p),
    latest: sketch.by !== undefined && p.finish <= sketch.by && plain ? sketch.start + sketch.by - p.finish : undefined,
    fixes: helped.fixes, question, tried: tried + helped.tried,
  }
}

/** The headline. It gets less certain as the evidence does. */
export function headline(v: Verdict): string {
  const { by, start } = v.day, { finish, proven } = v.plan, share = v.made / v.versions
  if (by === undefined) return finish === Infinity ? 'No order works.' : `${upper(span(finish - start))}, done at ${clock(finish)}.`
  if (finish <= by) {
    if (share === 1) return v.versions === 1 && by - finish < 5 ? `Yes, just. Done by ${clock(finish)}.` : `Yes. Done by ${clock(finish)}.`
    if (share >= 0.85) return 'Almost certainly.'
    if (share >= 0.55) return 'Probably, but it’s tight.'
    return 'Only if everything goes well.'
  }
  if (share >= 0.3) return 'Only if everything goes well.'
  if (share > 0 || !proven) return 'Probably not.'
  return finish === Infinity ? 'No. Not in any order.' : `No. ${clock(finish)} at the soonest.`
}
