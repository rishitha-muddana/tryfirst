// Scores first answers to the dinner and errand questions against plans that were built and checked.
//   npm run bench
import { readFileSync, writeFileSync } from 'node:fs'
import { problems } from '../../src/time/check.ts'
import { pin } from '../../src/time/judge.ts'
import { plan } from '../../src/time/plan.ts'
import type { Case } from './cases.ts'

const json = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'))
const cases: Case[] = json('./cases.json')
const { model, date, how, answers } = json('./answers.json') as { model: string; date: string; how: string; answers: Record<string, 'yes' | 'no'> }

const rows = cases.map((c) => {
  const day = pin(c.sketch)
  const p = plan(day, { tries: 2000, effort: 3_000_000, seed: c.id })
  if (p.slots.length) { const wrong = problems(p.slots, day, p.finish); if (wrong.length) throw new Error(`Case ${c.id}: ${wrong[0]}`) }
  const inTime = p.finish <= c.sketch.by!, first = answers[c.id]
  return { id: c.id, about: c.about, steps: c.sketch.tasks.length, first, found: inTime ? 'yes' : 'no', spare: Number.isFinite(p.finish) ? c.sketch.by! - p.finish : null, proven: inTime || p.proven, tried: p.tried }
})
const part = (rs: typeof rows) => ({ questions: rs.length, agree: rs.filter((r) => r.first === r.found).length, wronglyYes: rs.filter((r) => r.first === 'yes' && r.found === 'no').length, wronglyNo: rs.filter((r) => r.first === 'no' && r.found === 'yes').length })
const summary = {
  model, date, how, all: part(rows), dinner: part(rows.filter((r) => r.about === 'dinner')), errands: part(rows.filter((r) => r.about === 'errands')),
  proven: rows.filter((r) => r.proven).length, plansTried: rows.reduce((n, r) => n + r.tried, 0),
}
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ summary, rows }, null, 1) + '\n')
console.table(rows)
console.log(summary)
