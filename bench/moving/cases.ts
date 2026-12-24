// Writes the questions for the benchmark. Nothing here is solved.
//   npm run bench:cases
import { writeFileSync } from 'node:fs'
import { kind } from '../../src/space/catalog.ts'
import { random } from '../../src/random.ts'
import type { Size } from '../../src/space/types.ts'
import { vehicles } from '../../src/space/vehicles.ts'

export interface Case { id: number; vehicle: string; items: { kind: string; n: number; size: Size }[]; question: string }

const COUNT = 60
const FURNITURE: [string, number][] = [
  ['couch', 0.6], ['loveseat', 0.25], ['armchair', 0.3], ['queen mattress', 0.55], ['full mattress', 0.2], ['twin mattress', 0.25], ['box spring', 0.3], ['bed frame', 0.6],
  ['fridge', 0.2], ['washing machine', 0.15], ['dresser', 0.6], ['nightstand', 0.6], ['desk', 0.45], ['dining table', 0.45], ['dining chair', 0.45], ['office chair', 0.3],
  ['TV', 0.5], ['TV stand', 0.4], ['coffee table', 0.4], ['bookshelf', 0.45], ['rug', 0.3], ['floor lamp', 0.35], ['bike', 0.25], ['suitcase', 0.4],
]
const r = random(20261223)
const cases: Case[] = []
while (cases.length < COUNT) {
  const v = vehicles[Math.floor(r() * 3)]
  const room = v.inside[0] * v.inside[1] * v.inside[2]
  // Anything from half empty to clearly too much, so guessing one number never pays.
  const aim = room * (0.45 + r() * 0.85)
  const items: Case['items'] = []
  let used = 0
  for (const [id, chance] of [...FURNITURE].sort(() => r() - 0.5)) {
    if (r() > chance || used > aim * 0.8) continue
    const k = kind(id)
    const t = r()
    const size = k.sizes[0].map((a, i) => Math.round(a + (k.sizes[2][i] - a) * t)) as unknown as Size
    if (!k.tips && size[2] > v.inside[2]) continue
    const n = id === 'dining chair' ? 2 + 2 * Math.floor(r() * 3) : id === 'nightstand' || id === 'suitcase' ? 1 + Math.floor(r() * 2) : 1
    items.push({ kind: id, n, size })
    used += n * size[0] * size[1] * size[2]
  }
  const box = kind('box').sizes[Math.floor(r() * 3)]
  const boxes = Math.min(60, Math.max(5, Math.round((aim - used) / (box[0] * box[1] * box[2]))))
  items.push({ kind: 'box', n: boxes, size: box })
  const list = items.map((i) => `- ${i.n} ${i.n > 1 ? kind(i.kind).plural : i.kind}, ${i.size.join(' x ')} in${i.n > 1 ? ' each' : ''}`).join('\n')
  const upright = items.filter((i) => !kind(i.kind).tips).map((i) => i.kind)
  const bare = items.filter((i) => kind(i.kind).top === 'nothing').map((i) => i.kind)
  cases.push({
    id: cases.length + 1, vehicle: v.id, items,
    question: `I'm moving with a ${v.name.toLowerCase()} that is ${v.inside.join(' x ')} in inside (length x width x height). I have:\n${list}\n`
      + (upright.length ? `These must stay upright: ${upright.join(', ')}. ` : '') + (bare.length ? `Nothing can go on top of: ${bare.join(', ')}. ` : '')
      + `Mattresses can be bent a little. Everything else can be stacked or stood on end. What is the fewest trips I need?`,
  })
}
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases, null, 1) + '\n')
console.log(`${cases.length} questions written to bench/cases.json`)
