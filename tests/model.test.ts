import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { chat, tripsIn, yesIn } from '../src/model.ts'

it.each([['It should fit.\nTRIPS: 1', 1], ['You could try 1 trip, but\n**TRIPS: 2**', 2], ['You’ll need two trips.', 2], ['It all goes in a single load', 1], ['Three separate trips', 3], ['It depends.', null]])('reads trips from %j', (s, n) => expect(tripsIn(s)).toBe(n))

it.each([['It’s tight.\nANSWER: no', 'no'], ['No wait.\n**ANSWER: yes**', 'yes'], ['Yes, just about.', 'yes'], ['It depends.', null]])('reads a yes or no from %j', (s, a) => expect(yesIn(s)).toBe(a))

it('talks to an OpenAI-style service', async () => {
  let asked: { auth?: string; body?: { model: string; messages: { content: string }[] } } = {}
  const server = createServer((req, res) => {
    let raw = ''
    req.on('data', (d) => (raw += d)).on('end', () => {
      asked = { auth: req.headers.authorization, body: JSON.parse(raw) }
      res.setHeader('content-type', 'application/json').end(JSON.stringify({ choices: [{ message: { content: 'TRIPS: 2' } }] }))
    })
  }).listen(0)
  const url = `http://localhost:${(server.address() as AddressInfo).port}/v1/`
  try {
    expect(await chat('Will it fit?', { MODEL_URL: url, MODEL_NAME: 'tiny', MODEL_KEY: 'k' })).toBe('TRIPS: 2')
    expect(asked).toMatchObject({ auth: 'Bearer k', body: { model: 'tiny', messages: [{ content: 'Will it fit?' }] } })
  } finally { server.close() }
  await expect(chat('Hi', {})).rejects.toThrow(/MODEL_URL/)
})

it('keeps the numbers in the README true to the benchmark', () => {
  const summary = (name: string) => JSON.parse(readFileSync(`bench/${name}/results.json`, 'utf8')).summary
  const moving = summary('moving'), days = summary('days'), readme = readFileSync('README.md', 'utf8')
  expect(readme).toContain(`**${moving.all.agree + days.all.agree} of ${moving.all.moves + days.all.questions}`)
  for (const row of [`| Moving | ${moving.all.moves} | ${moving.all.agree} |`, `| Cooking dinner | ${days.dinner.questions} | ${days.dinner.agree} |`, `| Running errands | ${days.errands.questions} | ${days.errands.agree} |`]) expect(readme).toContain(row)
  expect(moving.all.tooMany).toBe(0)
  expect(days.proven).toBe(days.all.questions)
})
