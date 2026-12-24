import type { Day, Step } from './types.ts'

/** For each step, the least time that has to pass after it before everything is done. */
export function tails(day: Day): Map<string, number> {
  const next = new Map<string, Step[]>()
  for (const s of day.steps) for (const a of s.after) next.set(a, [...(next.get(a) ?? []), s])
  const out = new Map<string, number>()
  const tail = (s: Step): number => {
    const known = out.get(s.id)
    if (known !== undefined) return known
    const home = s.place && day.to ? day.travel(s.place, day.to) : 0
    const n = Math.max(home, ...(next.get(s.id) ?? []).map((o) => o.minutes + tail(o)))
    out.set(s.id, n)
    return n
  }
  day.steps.forEach(tail)
  return out
}

/** For each step, the soonest it could begin if nothing were ever busy. */
export function heads(day: Day): Map<string, number> {
  const byId = new Map(day.steps.map((s) => [s.id, s]))
  const out = new Map<string, number>()
  const head = (s: Step): number => {
    const known = out.get(s.id)
    if (known !== undefined) return known
    const there = day.start + (s.place && day.from ? day.travel(day.from, s.place) : 0)
    const n = Math.max(there, s.opens ?? 0, s.fixed ?? 0, ...s.after.map((a) => { const o = byId.get(a)!; return head(o) + o.minutes }))
    out.set(s.id, n)
    return n
  }
  day.steps.forEach(head)
  return out
}

export interface Reason { kind: 'shared' | 'chain'; what: string; minutes: number }

/**
 * The soonest anyone could finish, and why. Two arguments, neither of which needs a plan:
 * one thing can’t be used by more steps than it has room for, and some steps have to wait for others.
 */
export function soonest(day: Day): { at: number; reason?: Reason } {
  const head = heads(day), tail = tails(day)
  let at = day.start, reason: Reason | undefined
  for (const s of day.steps) {
    const n = head.get(s.id)! + s.minutes + tail.get(s.id)!
    if (n > at) { at = n; reason = { kind: 'chain', what: s.part, minutes: n - day.start } }
  }
  for (const [what, room] of Object.entries(day.room)) {
    const using = day.steps.filter((s) => s.uses.includes(what))
    if (!using.length) continue
    const work = using.reduce((n, s) => n + s.minutes, 0)
    const n = Math.min(...using.map((s) => head.get(s.id)!)) + Math.ceil(work / room) + Math.min(...using.map((s) => tail.get(s.id)!))
    if (n > at) { at = n; reason = { kind: 'shared', what, minutes: work } }
  }
  return { at, reason }
}
