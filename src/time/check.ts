import type { Day, Slot } from './types.ts'

const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`

/**
 * Looks at a finished plan from scratch and lists every rule it breaks.
 * It shares no code with the planner, so a mistake there can’t hide here.
 */
export function problems(slots: readonly Slot[], day: Day, finish?: number): string[] {
  const wrong: string[] = []
  const at = new Map(slots.map((s) => [s.step.id, s]))
  for (const step of day.steps) if (!at.has(step.id)) wrong.push(`${step.name} was left out`)
  if (at.size !== slots.length) wrong.push('something was planned twice')

  for (const { step, start, end } of slots) {
    if (end - start !== step.minutes) wrong.push(`${step.name} was given ${end - start} minutes, not ${step.minutes}`)
    if (start < day.start) wrong.push(`${step.name} starts before ${clock(day.start)}`)
    if (step.fixed !== undefined && start !== step.fixed) wrong.push(`${step.name} has to be at ${clock(step.fixed)}`)
    if (step.opens !== undefined && start < step.opens) wrong.push(`${step.name} starts before it opens`)
    if (step.closes !== undefined && end > step.closes) wrong.push(`${step.name} runs past closing time`)
    for (const a of step.after) if ((at.get(a)?.end ?? Infinity) > start) wrong.push(`${step.name} starts before ${at.get(a)?.step.name ?? a} is done`)
  }

  // Count what is in use, minute by minute.
  for (const [thing, room] of Object.entries(day.room)) {
    const busy = new Map<number, number>()
    for (const s of slots) if (s.step.uses.includes(thing)) for (let m = s.start; m < s.end; m++) busy.set(m, (busy.get(m) ?? 0) + 1)
    const over = [...busy].find(([, n]) => n > room)
    if (over) wrong.push(`${over[1]} things need the ${thing} at ${clock(over[0])}, and there’s room for ${room}`)
  }

  // Follow the traveller from place to place.
  let where = day.from, free = day.start
  for (const { step, start, end } of slots.filter((s) => s.step.place).sort((a, b) => a.start - b.start)) {
    const drive = where === undefined ? 0 : day.travel(where, step.place!)
    if (free + drive > start) wrong.push(`there’s no time to get to ${step.place} for ${step.name}`)
    where = step.place
    free = end
  }
  if (finish !== undefined) {
    const home = where !== undefined && day.to !== undefined ? free + day.travel(where, day.to) : free
    const last = Math.max(home, ...slots.map((s) => s.end))
    if (finish !== last) wrong.push(`it says it’s done at ${clock(finish)}, but it’s done at ${clock(last)}`)
  }
  return wrong
}
