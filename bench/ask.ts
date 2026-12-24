// Puts every question to a model of your choice and saves its first answers.
//   Set MODEL_URL and MODEL_NAME in .env (see .env.example), then: npm run bench:ask
import { readFileSync, writeFileSync } from 'node:fs'
import { chat, tripsIn, yesIn } from '../src/model.ts'

try { process.loadEnvFile() } catch { /* .env is optional */ }

const sets = [
  { name: 'moving', end: 'End with a line that says TRIPS: and the number.', find: tripsIn },
  { name: 'days', end: 'End with a line that says ANSWER: and yes or no.', find: yesIn },
]
for (const { name, end, find } of sets) {
  const cases: { id: number; question: string }[] = JSON.parse(readFileSync(new URL(`./${name}/cases.json`, import.meta.url), 'utf8'))
  const answers: Record<string, number | string> = {}
  for (const c of cases) {
    const reply = await chat(`${c.question}\n\n${end}`), found = find(reply)
    if (found === null) throw new Error(`${name}, question ${c.id}: no answer in the reply:\n${reply.slice(-300)}`)
    answers[c.id] = found
    console.log(`${name} ${c.id}/${cases.length}: ${found}`)
  }
  writeFileSync(new URL(`./${name}/answers.json`, import.meta.url), JSON.stringify({ model: process.env.MODEL_NAME, date: new Date().toISOString().slice(0, 10), how: 'Each question asked once, on its own, with no tools.', answers }, null, 1) + '\n')
}
console.log('Saved. Now run: npm run bench')
