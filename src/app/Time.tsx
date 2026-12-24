import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { drawDay } from '../draw/day.ts'
import { during } from '../draw/lanes.ts'
import { clock, headline, pin, span, VERSIONS, type Sketch, type Verdict } from '../time/judge.ts'
import { LIKE, read, type About } from '../time/read.ts'
import type { Plan } from '../time/types.ts'
import { Answers, number, Versions } from './Answer.tsx'
import type { DayExample } from './examples.ts'
import { Stage, type Show } from './Stage.tsx'
import { useTest } from './use-test.ts'

const NONE: Plan = { slots: [], finish: Infinity, proven: false, tried: 0 }
const toInput = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const fromInput = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5)
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
const LIMITS: Record<string, string> = { oven: 'Dishes in the oven at once', burner: 'Burners', you: 'People cooking' }

function Steps({ sketch, plan, change }: { sketch: Sketch; plan?: Plan; change: (s: Sketch) => void }) {
  const at = new Map(plan?.slots.map((s) => [s.step.id, s.start]))
  const rows = [...sketch.tasks].sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0))
  const travels = sketch.tasks.some((t) => t.place) && !Object.keys(sketch.roads ?? {}).length
  const count = (n: string) => Math.max(1, Math.min(240, Math.round(+n) || 1))
  return (
    <section className="sizes" aria-labelledby="steps">
      <h2 id="steps">The plan, and what it assumed</h2>
      <p>Change anything that’s wrong and it tests again.</p>
      <div className="facts">
        <label>Start<input type="time" value={toInput(sketch.start)} onChange={(e) => { if (e.target.value) change({ ...sketch, start: fromInput(e.target.value) }) }} /></label>
        <label>Done by<input type="time" value={sketch.by === undefined ? '' : toInput(sketch.by)} onChange={(e) => change({ ...sketch, by: e.target.value ? fromInput(e.target.value) : undefined })} /></label>
        {sketch.limits.map((l) => <label key={l}>{LIMITS[l] ?? `${upper(l)}, uses at once`}<input type="number" min={1} max={9} value={sketch.room[l]} onChange={(e) => change({ ...sketch, room: { ...sketch.room, [l]: Math.min(9, count(e.target.value)) } })} /></label>)}
        {travels && <label>Minutes between stops<input type="number" min={1} max={120} value={Math.round((sketch.between[0] + sketch.between[1]) / 2)} onChange={(e) => { const n = Math.min(120, count(e.target.value)); change({ ...sketch, between: [n, n] }) }} /></label>}
      </div>
      <ul className="plan">
        {rows.map((t) => {
          const [lo, hi] = t.minutes, start = at.get(t.id)
          const extra = [lo !== hi && `usually ${lo} to ${hi}`, t.closes && `closes ${clock(t.closes)}`, t.fixed && `has to be at ${clock(t.fixed)}`].filter(Boolean).join(', ')
          return (
            <li key={t.id}>
              <span className="when">{start === undefined ? '' : clock(start)}</span>
              <span className="what"><b>{t.name}</b>{extra && <small>{extra}</small>}</span>
              <label><input type="number" min={1} max={240} value={Math.round((lo + hi) / 2)} aria-label={`Minutes for: ${t.name}`} onChange={(e) => { const n = count(e.target.value); change({ ...sketch, tasks: sketch.tasks.map((o) => (o.id === t.id ? { ...o, minutes: [n, n] } : o)) }) }} /> min</label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Will it be done in time? For dinner, errands, and any other day an AI model has written down. */
export function Time({ top, about, examples = [], own }: { top: ReactNode; about?: About; examples?: DayExample[]; own?: { question: string; sketch: Sketch } }) {
  const [text, setText] = useState(own?.question ?? examples[0].text)
  const [state, set] = useState(() => {
    const r = own ? undefined : read(examples[0].text)!
    return { sketch: own?.sketch ?? examples[0].sketch ?? r!.sketch, unknown: r?.unknown ?? [], guessed: r?.guessed ?? [], about: r?.about ?? about }
  })
  const [first, setFirst] = useState<string | undefined>(own ? undefined : examples[0].first)
  const [saved, setSaved] = useState(!!first)
  const test = useTest('time')
  const { sketch, unknown } = state

  const start = (next: typeof state) => { set(next); if (next.sketch.tasks.length) test.run({ sketch: next.sketch }); else test.clear() }
  const ask = (words: string) => {
    const known = examples.find((e) => e.text === words), r = read(words)
    setFirst(known?.first); setSaved(!!known?.first)
    start(r ? { sketch: known?.sketch ?? r.sketch, unknown: r.unknown, guessed: r.guessed, about: r.about } : { ...state, sketch: { ...sketch, tasks: [] }, unknown: [], guessed: [] })
  }
  /** A first answer belongs to the question it answered. Once the question changes, it goes. */
  const forget = () => { setFirst(undefined); setSaved(false) }
  // A finish time earlier than the start means the next day.
  const change = (s: Sketch) => { forget(); start({ ...state, sketch: { ...s, by: s.by === undefined ? undefined : s.by <= s.start ? s.by + 1440 : s.by - s.start > 1440 ? s.by - 1440 : s.by } }) }
  useEffect(() => { start(state) /* once, on arrival */ }, [])

  const { plan = NONE } = test
  const day = useMemo(() => pin(sketch), [sketch])
  const verdict = test.verdict && ({ ...test.verdict, day } as Verdict)
  const show = useMemo((): Show => {
    const end = plan.slots.length ? plan.finish : day.start
    return {
      key: plan, from: day.start, to: end, lasts: 9, rest: day.start + Math.round((end - day.start) * 0.45), play: 'Play', slider: 'Time of day',
      label: plan.slots.length ? `The plan from ${clock(day.start)} to ${clock(plan.finish)}: ${plan.slots.map((s) => `${s.step.name} at ${clock(s.start)}`).join(', ')}` : 'Nothing planned yet',
      words: (at) => { const now = during(plan, Math.floor(at)); return [clock(Math.floor(at)), now.length ? now.map((s) => s.step.name).join(', ') : at >= end ? 'All done' : day.steps.some((s) => s.place) ? 'On the way' : 'Waiting'] },
      paint: (ctx, w, h, at) => drawDay(ctx, w, h, plan, day, at),
    }
  }, [plan, day])

  const inTime = verdict && verdict.plan.finish <= (sketch.by ?? Infinity)
  const word = !first || !verdict ? null : (first === 'yes') === inTime ? 'The test agrees.' : inTime ? 'There is a way.' : verdict.plan.proven ? 'There’s no order that makes it.' : 'No order was found that makes it.'
  const strangers = state.about && unknown.map((u) => (
    <fieldset className="question" key={u}>
      <legend>{state.about === 'dinner' ? `How is the ${u} made?` : `How long does the ${u} take?`}</legend>
      <p>There are no timings for it, so it’s left out for now.</p>
      {LIKE[state.about!].map((l) => <button type="button" key={l.name} onClick={() => { forget(); start({ ...state, unknown: unknown.filter((o) => o !== u), sketch: { ...sketch, tasks: [...sketch.tasks, ...l.tasks(u)] } }) }}>{l.name}</button>)}
    </fieldset>
  ))

  return (
    <>
      <div className="side">
        {top}
        {!own && (
          <>
            <form onSubmit={(e) => { e.preventDefault(); ask(text) }}>
              <label htmlFor="ask">{about === 'dinner' ? 'What are you cooking, and when do you eat?' : 'Where are you going, and when must you be back?'}</label>
              <textarea id="ask" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="row"><button className="go">Test it</button></div>
            </form>
            <p className="try">Or try: {examples.map((x) => <button type="button" key={x.name} aria-pressed={text === x.text} onClick={() => { setText(x.text); ask(x.text) }}>{x.name}</button>)}</p>
          </>
        )}
        <div className="answer" aria-live="polite" aria-busy={test.running}>
          {!sketch.tasks.length && (
            <div className="nothing">
              <h2>{about === 'dinner' ? 'What are you cooking?' : 'Where are you going?'}</h2>
              <p>{about === 'dinner' ? 'Name a few dishes, like roast chicken, mashed potatoes and a pie.' : 'Name a few stops, like the bank, the post office and groceries.'} For any other kind of question, use “Your own question”.</p>
            </div>
          )}
          {sketch.tasks.length > 0 && (
            <>
              <Answers
                first={first ? { said: first === 'yes' ? 'Yes' : 'No', wrong: !!verdict && (first === 'yes') !== inTime } : undefined}
                saved={saved} choices={['Yes', 'No']} pick={(c) => setFirst(c.toLowerCase())} question={text.trim()}
                tested={verdict ? headline(verdict) : 'Trying it…'}
                note={[verdict && unknown.length ? `Not counting the ${unknown.join(' or ')}.` : '', word ?? (test.running ? `${number(test.tried)} plans tried` : '')].join(' ').trim()}
              />
              {strangers}
              {(test.running || (verdict && verdict.versions > 1 && sketch.by !== undefined)) && (
                <Versions total={VERSIONS} done={test.done} yes={verdict?.made}>
                  {verdict ? <>Nothing takes exactly as long as planned, so it tried {verdict.versions} likely versions. <b>{verdict.made} were done in time.</b></> : 'Trying other likely timings…'}
                </Versions>
              )}
              {verdict && (
                <p className="proof">
                  {verdict.why && <b>{verdict.why} </b>}
                  {verdict.latest !== undefined && verdict.latest - sketch.start >= 5 && <b>You could start as late as {clock(verdict.latest)}. </b>}
                  {verdict.plan.finish === Infinity ? '' : verdict.plan.proven ? 'No order finishes sooner.' : 'This is the best order it found. A quicker one may exist.'} {number(verdict.tried)} plans tried.
                </p>
              )}
              {verdict && verdict.fixes.length > 0 && (
                <div className="fixes">
                  <h2>What would work</h2>
                  {verdict.fixes.slice(0, 3).map((f) => <button type="button" key={f.text} onClick={() => change(f.sketch)}>{upper(f.text)}<small>Done by {clock(f.finish)}</small></button>)}
                </div>
              )}
              {verdict?.question && (
                <fieldset className="question">
                  <legend>{verdict.question.ask}</legend>
                  <p>This is what the answer depends on most.</p>
                  {verdict.question.answers.map((m) => <button type="button" key={m} onClick={() => change({ ...sketch, tasks: sketch.tasks.map((t) => (t.id === verdict.question!.task ? { ...t, minutes: [m, m] } : t)) })}>About {span(m)}</button>)}
                </fieldset>
              )}
            </>
          )}
        </div>
        {state.guessed.length > 0 && sketch.tasks.length > 0 && <p className="proof">You didn’t say {state.guessed.map((g) => (g === 'start' ? 'when you start' : 'when it has to be done')).join(' or ')}{state.guessed.includes('start') ? ', so it guessed. Fix it below.' : '. Add it below for a yes or no.'}</p>}
        {sketch.tasks.length > 0 && <Steps sketch={sketch} plan={test.plan} change={change} />}
      </div>
      <div className="view"><Stage show={show} /></div>
    </>
  )
}
