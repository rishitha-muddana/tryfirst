import { useState, type ReactNode } from 'react'

export const number = (n: number) => n.toLocaleString('en-US')
export const plural = (n: number, one: string) => `${number(n)} ${one}${n === 1 ? '' : 's'}`

export interface First { said: string; wrong: boolean }

/** The two answers side by side: what the AI model said, and what trying it showed. */
export function Answers({ first, saved, choices, pick, question, tested, note }: {
  first?: First; saved: boolean; choices: string[]; pick: (choice: string) => void; question: string; tested: string; note: string
}) {
  const [copied, setCopied] = useState('')
  return (
    <div className="answers">
      <div>
        <h2>First answer</h2>
        {first ? <p className={first.wrong ? 'crossed' : ''}>{first.said}</p> : (
          <div className="mine">
            <span>What did your AI model say?</span>
            {choices.map((c) => <button type="button" key={c} onClick={() => pick(c)}>{c}</button>)}
          </div>
        )}
        {saved && first ? <small>An AI model’s reply, before any testing</small> : (
          <button type="button" className="copy" onClick={() => void navigator.clipboard.writeText(question).then(() => setCopied(question))}>{copied === question ? 'Copied. Ask any AI model' : 'Copy the question'}</button>
        )}
      </div>
      <div className="tested">
        <h2>Tested answer</h2>
        <p>{tested}</p>
        <small>{note}</small>
      </div>
    </div>
  )
}

/** One square for each likely version it tried. */
export function Versions({ total, done, yes, children }: { total: number; done: number; yes?: number; children: ReactNode }) {
  return (
    <div className="versions">
      <div className="dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={yes !== undefined ? (i < yes ? 'yes' : 'no') : i < done ? 'done' : ''} />)}</div>
      <p>{children}</p>
    </div>
  )
}
