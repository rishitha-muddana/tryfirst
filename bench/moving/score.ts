// Scores first answers against loads that were actually built and checked.
//   npm run bench
import { readFileSync, writeFileSync } from 'node:fs'
import type { Case } from './cases.ts'
import { handling, kind } from '../../src/space/catalog.ts'
import { problems } from '../../src/space/check.ts'
import { ADVICE, pack, packBy } from '../../src/space/pack.ts'
import type { Piece } from '../../src/space/types.ts'
import { vehicle } from '../../src/space/vehicles.ts'

const json = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'))
const cases: Case[] = json('./cases.json')
const { model, date, how, answers } = json('./answers.json') as { model: string; date: string; how: string; answers: Record<string, number> }

export const piecesOf = (c: Case): Piece[] => c.items.flatMap((i, at) => {
  const k = kind(i.kind)
  return Array.from({ length: i.n }, (_, n) => ({ ...handling(k), id: `${at}-${n}`, group: `${at}`, name: `${i.kind} ${n + 1}`, size: i.size }))
})

const rows = cases.map((c) => {
  const v = vehicle(c.vehicle)
  const pieces = piecesOf(c)
  let plan = pack(pieces, v, { tries: 3000, seed: c.id })
  // When the first answer says fewer trips, search much longer before disagreeing with it.
  if (answers[c.id] < plan.trips.length && !plan.proven) {
    const again = pack(pieces, v, { tries: 30000, seed: c.id + 1000, goal: answers[c.id] })
    plan = again.trips.length < plan.trips.length ? { ...again, tried: plan.tried + again.tried } : { ...plan, tried: plan.tried + again.tried }
  }
  const wrong = plan.trips.flatMap((t) => problems(t, v))
  if (wrong.length) throw new Error(`Case ${c.id}: ${wrong[0]}`)
  const found = plan.trips.length
  const first = answers[c.id]
  // More trips than a load we hold in our hands: wrong. Fewer than is possible: wrong.
  // Between the two, nobody knows yet, and it is counted as unsettled.
  const verdict = first > found ? 'too many' : first < plan.atLeast ? 'too few' : plan.proven ? 'right' : first === found ? 'unsettled, same' : 'unsettled, fewer'
  const full = pieces.reduce((n, p) => n + p.size[0] * p.size[1] * p.size[2], 0) / (v.inside[0] * v.inside[1] * v.inside[2])
  const advice = Object.fromEntries(Object.keys(ADVICE).map((a) => [a, packBy(a, pieces, v)]))
  return { id: c.id, vehicle: c.vehicle, pieces: pieces.length, full: +full.toFixed(2), first, found, atLeast: plan.atLeast, proven: plan.proven, verdict, tried: plan.tried, advice }
})

const count = (f: (r: (typeof rows)[0]) => boolean) => rows.filter(f).length
const n = rows.length
const part = (rs: typeof rows) => ({ moves: rs.length, agree: rs.filter((r) => r.first === r.found).length, tooFew: rs.filter((r) => r.first < r.found).length, tooMany: rs.filter((r) => r.first > r.found).length })
const summary = {
  cases: n, model, date, how,
  all: part(rows),
  byFullness: { 'under half full': part(rows.filter((r) => r.full < 0.5)), 'half to completely full': part(rows.filter((r) => r.full >= 0.5 && r.full <= 1)), 'more than it can hold': part(rows.filter((r) => r.full > 1)) },
  proven: count((r) => r.proven),
  provenRight: count((r) => r.verdict === 'right'),
  provenWrong: count((r) => r.verdict.startsWith('too')),
  loadingsBuilt: rows.reduce((s, r) => s + r.tried, 0),
  advice: Object.fromEntries(Object.keys(ADVICE).map((a) => [a, count((r) => r.advice[a] === r.found)])),
}
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ summary, rows }, null, 1) + '\n')
console.table(rows.map(({ advice: _, tried: __, ...r }) => r))
console.log(summary)
