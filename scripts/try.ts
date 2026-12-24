// The whole idea in a terminal.
//   npm run try -- "roast chicken, mashed potatoes and a pie, one oven, start at 4, ready by 7"
//   npm run try -- examples/laundry-night.json
import { existsSync, readFileSync } from 'node:fs'
import { read as readThings } from '../src/space/read.ts'
import { vehicle } from '../src/space/vehicles.ts'
import { read as readDay } from '../src/time/read.ts'
import { clock } from '../src/time/judge.ts'
import { ask, parse, report, tryIt, type World } from '../src/world.ts'
import { chat } from '../src/model.ts'

try { process.loadEnvFile() } catch { /* .env is optional */ }

const text = process.argv.slice(2).join(' ').trim()
if (!text) {
  console.log('Ask about a move, a meal or a round of errands:\n  npm run try -- "a couch, a queen bed and about 20 boxes, 10 ft truck"\nor try a question written as JSON:\n  npm run try -- examples/laundry-night.json')
  process.exit(0)
}
const inches = (s: readonly number[]) => s.map(Math.round).join(' × ')
const ready = async (): Promise<{ world: World; notes: string[] }> => {
  if (text.endsWith('.json') && existsSync(text)) return { world: parse(readFileSync(text, 'utf8')), notes: [] }
  const move = readThings(text), day = readDay(text)
  if (day?.sketch.tasks.length && day.sketch.tasks.length > move.lines.length) {
    const s = day.sketch
    return { world: { kind: 'time', question: text, sketch: s }, notes: [`Start ${clock(s.start)}${day.guessed.includes('start') ? ' (you didn’t say)' : ''}${s.by ? `, done by ${clock(s.by)}` : ''}`, ...s.tasks.map((t) => `${t.name}, ${t.minutes[0] === t.minutes[1] ? t.minutes[0] : t.minutes.join('–')} min`), ...day.unknown.map((u) => `Left out: ${u}. There are no timings for it.`)] }
  }
  if (move.lines.length) {
    const v = vehicle(move.vehicle ?? 'van')
    return { world: { kind: 'space', question: text, vehicle: v, lines: move.lines }, notes: [`${v.name}, ${inches(v.inside)} in inside${move.vehicle ? '' : ' (you didn’t say which)'}`, ...move.lines.map((l) => `${l.count[0] === l.count[1] ? l.count[0] : l.count.join('–')} × ${l.name}, ${inches(l.sizes[l.picked ?? 1])} in`), ...move.unknown.map((u) => `Left out: ${u.name}. There’s no size for it.`)] }
  }
  // Anything else: an AI model writes it down, and this tries it.
  if (process.env.MODEL_URL) return { world: parse(await chat(ask(text))), notes: [`Written down by ${process.env.MODEL_NAME}`] }
  throw new Error('It doesn’t know this kind of question on its own. Set MODEL_URL so an AI model can write it down first. .env.example shows how.')
}
try {
  const { world, notes } = await ready()
  console.log(`\n${report(tryIt(world))}\n`)
  if (notes.length) console.log(`What it assumed:\n${notes.map((n) => `  ${n}`).join('\n')}\n`)
} catch (e) { console.error((e as Error).message); process.exit(1) }
