// Writes the dinner and errand questions for the benchmark. Nothing here is solved.
//   npm run bench:cases
import { writeFileSync } from 'node:fs'
import { random } from '../../src/random.ts'
import { dishes, stops } from '../../src/time/catalog.ts'
import { clock, road, type Sketch } from '../../src/time/judge.ts'
import { dishTasks, stopTask } from '../../src/time/read.ts'

export interface Case { id: number; about: 'dinner' | 'errands'; sketch: Sketch; question: string }

const EACH = 20
const r = random(20261224)
const pick = ([lo, hi]: readonly [number, number]) => { const n = Math.round(lo + (hi - lo) * r()); return [n, n] as const }
const shuffled = <T>(list: readonly T[]) => list.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
const five = (n: number) => Math.round(n / 5) * 5
const cases: Case[] = []

while (cases.length < EACH) {
  const chosen = shuffled(dishes.filter((d) => d.id !== 'turkey')).slice(0, 3 + Math.floor(r() * 4))
  const tasks = chosen.flatMap((d) => dishTasks(d)).map((t) => ({ ...t, minutes: pick(t.minutes) }))
  const total = (thing: string) => tasks.filter((t) => t.uses.includes(thing)).reduce((n, t) => n + t.minutes[0], 0)
  const chain = Math.max(...chosen.map((d) => tasks.filter((t) => t.part === d.id).reduce((n, t) => n + t.minutes[0], 0)))
  // The deadline is near the biggest single demand, sometimes under and mostly over, so guessing never pays.
  const start = 16 * 60 + 30 * Math.floor(r() * 3)
  const by = start + five(Math.max(total('oven'), total('you'), chain) * (0.95 + r() * 0.4))
  const where = (uses: readonly string[]) => [uses.includes('you') && 'hands-on', uses.includes('oven') && 'in the oven', uses.includes('burner') && 'on a burner', !uses.length && 'just waiting'].filter(Boolean).join(', ')
  const list = chosen.map((d) => `- ${d.id}: ${tasks.filter((t) => t.part === d.id).map((t) => `${t.name.toLowerCase()} ${t.minutes[0]} min (${where(t.uses)})`).join(', then ')}`).join('\n')
  cases.push({
    id: cases.length + 1, about: 'dinner', sketch: { start, by, room: { oven: 1, burner: 4, you: 1 }, limits: ['oven', 'burner', 'you'], tasks, between: [0, 0], fresh: true },
    question: `I'm cooking alone and start at ${clock(start)}. The oven holds one dish at a time and there are four burners. I can only do one hands-on step at a time. I'm making:\n${list}\nCan everything be ready by ${clock(by)}?`,
  })
}
while (cases.length < 2 * EACH) {
  const chosen = shuffled(stops.filter((s) => !['lunch', 'dmv', 'return a package'].includes(s.id))).slice(0, 4 + Math.floor(r() * 3))
  const spots = new Map(['home', ...chosen.map((s) => s.id)].map((name) => [name, [r() * 18, r() * 18]]))
  const names = [...spots.keys()], roads: Sketch['roads'] = {}
  for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
    const [p, q] = [spots.get(a)!, spots.get(b)!], n = Math.round(4 + Math.hypot(p[0] - q[0], p[1] - q[1]))
    roads[road(a, b)] = [n, n]
  }
  const legs = Object.values(roads).map(([n]) => n)
  const start = 12 * 60 + 30 * Math.floor(r() * 5)
  let tasks = chosen.map((s) => stopTask(s)).map((t) => ({ ...t, minutes: pick(t.minutes) }))
  const guess = tasks.reduce((n, t) => n + t.minutes[0], 0) + (tasks.length + 1) * (legs.reduce((a, b) => a + b, 0) / legs.length)
  const by = start + five(guess * (0.8 + r() * 0.3))
  // One place shuts early or has a set time, so the order matters.
  const odd = Math.floor(r() * tasks.length), when = start + five(guess * (0.3 + r() * 0.5))
  const set = tasks[odd].id === 'school' || r() < 0.4
  tasks = tasks.map((t, i) => ({ ...t, opens: undefined, closes: i === odd && !set ? when : undefined, fixed: i === odd && set ? when : undefined }))
  const list = tasks.map((t) => `- ${t.id}: ${t.minutes[0]} min${t.closes ? `, closes at ${clock(t.closes)} and I have to be finished by then` : t.fixed ? `, has to begin at exactly ${clock(t.fixed)}` : ''}`).join('\n')
  const drives = Object.entries(roads).map(([k, [n]]) => `${k.replace(' > ', '–')} ${n}`).join(', ')
  cases.push({
    id: cases.length + 1, about: 'errands', sketch: { start, by, room: { you: 1 }, limits: [], tasks, from: 'home', to: 'home', between: [10, 10], roads },
    question: `I leave home at ${clock(start)} and have to do these in any order, then get back home:\n${list}\nDriving times in minutes: ${drives}.\nCan I be home by ${clock(by)}?`,
  })
}
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases, null, 1) + '\n')
console.log(`${cases.length} questions written to bench/days/cases.json`)
