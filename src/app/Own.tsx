import { useState, type ReactNode } from 'react'
import { ask, parse, type World } from '../world.ts'
import { owns } from './examples.ts'
import { Space } from './Space.tsx'
import { Time } from './Time.tsx'

/** Any other question. An AI model writes it down, and the page tries it. */
export function Own({ top }: { top: ReactNode }) {
  const [question, setQuestion] = useState('')
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState(false)
  const [wrong, setWrong] = useState('')
  const [open, setOpen] = useState<{ n: number; name?: string; world: World }>(() => ({ n: 0, name: owns[0].name, world: parse(owns[0].world) }))
  const load = (input: unknown, name?: string) => {
    try { const world = parse(input); setOpen((o) => ({ n: o.n + 1, name, world })); setWrong('') }
    catch (e) { setWrong((e as Error).message) }
  }
  const { world } = open
  const head = (
    <>
      {top}
      <p className="try">See one that’s done: {owns.map((o) => <button type="button" key={o.name} aria-pressed={open.name === o.name} onClick={() => load(o.world, o.name)}>{o.name}</button>)}</p>
      <details className="bring">
        <summary>Bring your own question</summary>
        <form onSubmit={(e) => { e.preventDefault(); load(reply) }}>
          <label htmlFor="own">1. Write your question. Anything about space, time, travel or sharing works.</label>
          <textarea id="own" rows={3} value={question} placeholder="Three of us have to set up 80 chairs, a stage and the lights by 6. Can we?" onChange={(e) => { setQuestion(e.target.value); setCopied(false) }} />
          <button type="button" className="go" onClick={() => void navigator.clipboard.writeText(ask(question)).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy it for an AI model'}</button>
          <label htmlFor="reply">2. Paste it into any AI model, then paste what it sends back here.</label>
          <textarea id="reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
          <button className="go">Try it</button>
          {wrong && <p className="wrong" role="alert">{wrong}</p>}
        </form>
      </details>
      <p className="asked">{world.question}</p>
    </>
  )
  return world.kind === 'space' ? <Space key={open.n} top={head} own={world} /> : <Time key={open.n} top={head} own={world} />
}
