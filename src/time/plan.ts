import { random } from '../random.ts'
import { soonest, tails } from './bound.ts'
import { problems } from './check.ts'
import type { Day, Plan, Slot, Step } from './types.ts'

/** The soonest `step` can begin around what is already planned, or Infinity if it no longer can. */
function earliest(step: Step, slots: readonly Slot[], day: Day): number {
  let from = Math.max(day.start, step.opens ?? 0, step.fixed ?? 0)
  if (step.place && day.from) from = Math.max(from, day.start + day.travel(day.from, step.place))
  for (const s of slots) if (step.after.includes(s.step.id)) from = Math.max(from, s.end)
  const last = Math.min(step.fixed ?? Infinity, (step.closes ?? Infinity) - step.minutes)

  for (let t = from; t <= last;) {
    // Either it fits here, or something in the way says how far to jump.
    let jump = 0
    const end = t + step.minutes
    if (step.place) for (const s of slots) {
      if (!s.step.place) continue
      const there = s.end + day.travel(s.step.place, step.place), back = end + day.travel(step.place, s.step.place)
      if (t < there && back > s.start) jump = Math.max(jump, there)
    }
    for (const thing of step.uses) {
      const room = day.room[thing] ?? 1
      const during = slots.filter((s) => s.start < end && s.end > t && s.step.uses.includes(thing))
      if (during.length < room) continue
      // It’s busiest just as something begins, so only those moments need counting.
      for (const m of [t, ...during.map((s) => s.start).filter((m) => m > t)]) {
        const now = during.filter((s) => s.start <= m && s.end > m)
        if (now.length >= room) jump = Math.max(jump, Math.min(...now.map((s) => s.end)))
      }
    }
    if (!jump) return t
    t = jump
  }
  return Infinity
}

const finishOf = (slots: readonly Slot[], day: Day) =>
  slots.reduce((n, s) => Math.max(n, s.end + (s.step.place && day.to ? day.travel(s.step.place, day.to) : 0)), day.start)

/** Plans the steps one at a time, always taking the ready one that ranks first. */
function build(day: Day, rank: Map<string, number>): Slot[] | null {
  const slots: Slot[] = []
  const left = new Set(day.steps)
  while (left.size) {
    let next: Step | undefined
    for (const s of left) if (s.after.every((a) => slots.some((o) => o.step.id === a)) && (!next || rank.get(s.id)! > rank.get(next.id)!)) next = s
    if (!next) return null
    const start = earliest(next, slots, day)
    if (start === Infinity) return null
    slots.push({ step: next, start, end: start + next.minutes })
    left.delete(next)
  }
  return slots
}

/** Moves everything as late as it can go without finishing later, so food is hot when it’s served. */
function later(slots: Slot[], day: Day): Slot[] {
  if (!day.fresh || day.steps.some((s) => s.place || s.opens !== undefined || s.closes !== undefined || s.fixed !== undefined)) return slots
  const finish = finishOf(slots, day)
  // The same planner on the day run backwards.
  const back: Day = { ...day, start: 0, steps: day.steps.map((s) => ({ ...s, after: day.steps.filter((o) => o.after.includes(s.id)).map((o) => o.id) })) }
  const done: Slot[] = []
  for (const { step } of [...slots].sort((a, b) => b.end - a.end)) {
    const s = back.steps.find((o) => o.id === step.id)!
    const start = earliest(s, done, back)
    done.push({ step: s, start, end: start + s.minutes })
  }
  if (finishOf(done, back) > finish - day.start) return slots
  return done.map(({ step, start, end }) => ({ step: day.steps.find((o) => o.id === step.id)!, start: finish - end, end: finish - start }))
}

export interface Options {
  seed?: number
  /** Random plans to try before searching in earnest. */
  tries?: number
  /** Part-built plans to look at before giving up on certainty. 0 skips the full search. */
  effort?: number
}

/**
 * Finds the plan that finishes soonest.
 *
 * It starts with quick guesses, then works through every order in turn, dropping
 * each one as soon as it can no longer win. If it gets to the end, nothing beats the answer.
 */
export function plan(day: Day, { seed = 1, tries = 60, effort = 60_000 }: Options = {}): Plan {
  const tail = tails(day)
  const floor = soonest(day).at
  let best: Slot[] | null = null, finish = Infinity, tried = 0
  const keep = (slots: Slot[] | null) => {
    tried++
    if (!slots) return
    const f = finishOf(slots, day)
    if (f < finish) { finish = f; best = [...slots] }
  }

  const r = random(seed)
  for (let i = 0; i < tries && finish > floor; i++) {
    const wild = i === 0 ? 0 : 0.2 + r() * 1.2
    keep(build(day, new Map(day.steps.map((s) => [s.id, (tail.get(s.id)! + s.minutes) * (1 + wild * (r() - 0.5)) - (s.fixed ?? s.closes ?? 1440) * (day.to ? r() : 0)]))))
  }

  let proven = finish <= floor
  if (!proven && effort) {
    const steps = [...day.steps].sort((a, b) => tail.get(b.id)! + b.minutes - tail.get(a.id)! - a.minutes)
    const slots: Slot[] = [], placed = new Set<string>()
    let nodes = 0, ended = false
    // Every worthwhile plan can be built by adding steps in the order they begin.
    const go = (last: number, lastAt: number) => {
      if (slots.length === steps.length) return keep(slots)
      const work = new Map<string, number>()
      const options: { s: Step; at: number; i: number }[] = []
      for (const [i, s] of steps.entries()) {
        if (placed.has(s.id)) continue
        for (const thing of s.uses) work.set(thing, (work.get(thing) ?? 0) + s.minutes)
        const ready = s.after.every((a) => placed.has(a))
        const at = ready ? earliest(s, slots, day) : last
        if (at === Infinity || Math.max(at, last) + s.minutes + tail.get(s.id)! >= finish) { tried++; return }
        if (ready && (at > last || (at === last && i > lastAt))) options.push({ s, at, i })
      }
      for (const [thing, minutes] of work) {
        const room = day.room[thing] ?? 1
        const running = slots.reduce((n, s) => n + (s.step.uses.includes(thing) ? Math.max(0, s.end - last) : 0), 0)
        if (last + Math.ceil((minutes + running) / room) >= finish) { tried++; return }
      }
      for (const { s, at, i } of options.sort((a, b) => a.at - b.at)) {
        if (finish <= floor) return
        if (++nodes > effort) { ended = true; return }
        slots.push({ step: s, start: at, end: at + s.minutes }); placed.add(s.id)
        go(at, i)
        slots.pop(); placed.delete(s.id)
      }
    }
    go(day.start - 1, -1)
    proven = !ended || finish <= floor
  }
  if (!best) return { slots: [], finish: Infinity, proven, tried }
  const slots = later(best, day).sort((a, b) => a.start - b.start || a.end - b.end)
  const wrong = problems(slots, day, finish)
  if (wrong.length) throw new Error(`The planner broke a rule: ${wrong[0]}`)
  return { slots, finish, proven, tried }
}
