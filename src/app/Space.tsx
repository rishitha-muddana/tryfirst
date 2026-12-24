import { useEffect, useMemo, useState, type ReactNode } from 'react'
import results from '../../bench/moving/results.json'
import { drawScene } from '../draw/scene.ts'
import { kind, likes } from '../space/catalog.ts'
import { headline, pieces, VERSIONS } from '../space/judge.ts'
import { line, read, type Line, type Request } from '../space/read.ts'
import type { Load, Vehicle } from '../space/types.ts'
import { vehicle, vehicles } from '../space/vehicles.ts'
import { Answers, number, plural, Versions } from './Answer.tsx'
import { moves } from './examples.ts'
import { Stage, type Show } from './Stage.tsx'
import { useTest } from './use-test.ts'

const EMPTY: Load = []
const SIZES = ['Small', 'Usual', 'Large'] as const

function Sizes({ lines, change }: { lines: Line[]; change: (l: Line[]) => void }) {
  const edit = (id: string, with_: Partial<Line>) => change(lines.map((l) => (l.id === id ? { ...l, ...with_ } : l)))
  return (
    <section className="sizes" aria-labelledby="sizes">
      <h2 id="sizes">What it assumed</h2>
      <p>Change anything that’s wrong and it tests again.</p>
      <ul>
        {lines.map((l) => {
          const same = l.measured || String(l.sizes[0]) === String(l.sizes[2])
          const many = Math.round((l.count[0] + l.count[1]) / 2)
          return (
            <li key={l.id}>
              <label className="count"><span className="hidden">How many {l.plural}</span>
                <input type="number" min={0} max={80} value={many} onChange={(e) => { const n = Math.max(0, Math.min(80, +e.target.value || 0)); change(n ? lines.map((o) => (o.id === l.id ? { ...o, count: [n, n] } : o)) : lines.filter((o) => o.id !== l.id)) }} />
              </label>
              <span className="what"><b>{many === 1 ? l.name : l.plural}</b><small>{l.sizes[l.picked ?? 1].map(Math.round).join(' × ')} in{l.count[0] !== l.count[1] && `, ${l.count.join(' to ')} of them`}</small></span>
              {same ? <small className="given">{l.measured ? 'Your sizes' : 'Standard size'}</small> : (
                <select aria-label={`Size of the ${l.name}`} value={l.picked ?? 'unsure'} onChange={(e) => edit(l.id, { picked: e.target.value === 'unsure' ? undefined : (+e.target.value as 0 | 1 | 2) })}>
                  <option value="unsure">Not sure</option>
                  {SIZES.map((s, i) => <option key={s} value={i}>{s}: {(l.tell ?? kind(l.kind).tell)[i].toLowerCase()}</option>)}
                </select>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Will it all fit? For moving day, and for any other space an AI model has written down. */
export function Space({ top, own }: { top: ReactNode; own?: { question: string; vehicle: Vehicle; lines: Line[] } }) {
  const [text, setText] = useState(own?.question ?? moves[0].text)
  const [request, setRequest] = useState<Request>(() => (own ? { lines: own.lines, unknown: [] } : read(moves[0].text)))
  const [v, setVan] = useState<Vehicle>(own?.vehicle ?? vehicle('van'))
  const [first, setFirst] = useState<number | undefined>(own ? undefined : moves[0].first)
  const [saved, setSaved] = useState(!own)
  const [trip, setTrip] = useState(0)
  const test = useTest('space')
  const { lines, unknown } = request, once = !!v.once

  const start = (r: Request, to: Vehicle) => { setRequest(r); setVan(to); setTrip(0); if (r.lines.length) test.run({ lines: r.lines, vehicle: to }); else test.clear() }
  const ask = (words: string, known?: number) => { const r = read(words); setFirst(known); setSaved(known !== undefined); start(r, r.vehicle ? vehicle(r.vehicle) : v) }
  /** A first answer belongs to the question it answered. Once the question changes, it goes. */
  const forget = () => { setFirst(undefined); setSaved(false) }
  const change = (next: Line[]) => { forget(); start({ ...request, lines: next }, v) }
  const swap = (to: string) => { forget(); start(request, vehicle(to)) }
  useEffect(() => { start(request, v) /* once, on arrival */ }, [])

  const { plan, verdict } = test
  // With no second trip, everything after the first load is simply left behind.
  const trips = useMemo(() => (once && plan && plan.trips.length > 1 ? [plan.trips[0]] : plan?.trips ?? []), [plan, once])
  const behind = once ? plan?.trips.slice(1).flat() ?? [] : []
  const shown = trips[Math.min(trip, trips.length - 1)] ?? EMPTY
  const show = useMemo((): Show => {
    const stuck = verdict?.tooBig.length ? pieces(lines).filter((p) => verdict.tooBig.some((t) => t.name === p.group || p.name.startsWith(t.name))).slice(0, 2) : []
    const left = stuck.length ? [] : once ? plan?.trips.slice(1).flat().map((p) => p.piece) ?? [] : trips.length > 1 && trip === 0 ? trips.slice(1).flat().map((p) => p.piece) : []
    const outside = stuck.length ? stuck : left.length <= 4 ? left : []
    const count = shown.length, room = outside.length ? (once ? v.inside[0] * 0.75 : 74) : 0
    return {
      key: shown, from: 0, to: count, lasts: Math.min(3.2, count * 0.26), rest: count, play: 'Load', slider: 'Loading order',
      label: count ? `${v.name} loaded with ${shown.map((p) => p.piece.name).join(', ')}` : `An empty ${v.name.toLowerCase()}`,
      words: (at) => { const n = Math.ceil(at); return [`${n} of ${count}`, n ? shown[n - 1]?.piece.name ?? '' : 'Empty'] },
      paint: (ctx, w, h, at) => drawScene(ctx, w, h, { vehicle: v, load: shown, outside, stuck: stuck.length > 0, room, loaded: at }),
    }
  }, [v, shown, verdict, plan, trips, trip, lines, once])

  const tested = verdict?.plan.trips.length ?? 0
  const word = first === undefined || !tested ? null
    : once ? (first === tested || (first > 1 && tested > 1) ? 'The test agrees.' : first < tested ? (verdict!.plan.proven ? 'It can’t all go in.' : 'No way in was found.') : 'It does fit.')
      : first === tested ? 'The test agrees.' : first < tested ? (verdict!.plan.proven ? 'That was too few.' : 'That looks like too few.') : 'You can do it in fewer.'
  const inside = v.name.toLowerCase()
  const strangers = unknown.map((u) => (
    <fieldset className="question" key={u.name}>
      <legend>What {u.name.endsWith('s') ? 'are' : 'is'} the {u.name} closest to in size?</legend>
      <p>Not in the list of known things, so left out for now.</p>
      {likes.map((like) => (
        <button type="button" key={like.name} onClick={() => { forget(); start({ ...request, unknown: unknown.filter((o) => o !== u), lines: [...lines, line(kind(like.size[0] > 22 ? 'large box' : 'box'), u.count, { id: u.name, name: u.name, plural: u.name, sizes: [like.size, like.size, like.size], measured: true })] }, v) }}>{like.name}</button>
      ))}
    </fieldset>
  ))

  return (
    <>
      <div className="side">
        {top}
        {!own && (
          <>
            <form onSubmit={(e) => { e.preventDefault(); ask(text, moves.find((x) => x.text === text)?.first) }}>
              <label htmlFor="ask">Say what you’re moving, in your own words. Rough is fine.</label>
              <textarea id="ask" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="row">
                <label className="hidden" htmlFor="van">What you’re moving it in</label>
                <select id="van" value={v.id} onChange={(e) => swap(e.target.value)}>
                  {vehicles.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                <button className="go">Test it</button>
              </div>
            </form>
            <p className="try">Or try: {moves.map((x) => <button type="button" key={x.name} aria-pressed={text === x.text} onClick={() => { setText(x.text); ask(x.text, x.first) }}>{x.name}</button>)}</p>
          </>
        )}

        <div className="answer" aria-live="polite" aria-busy={test.running}>
          {!lines.length && !unknown.length && (
            <div className="nothing">
              <h2>What are you moving?</h2>
              <p>Name a few things and it can test them. Until then, here’s advice that has been tested: <b>put the biggest things in first</b>. On its own, that matched the best load found in {results.summary.advice['biggest first']} of {results.summary.all.moves} moves.</p>
            </div>
          )}
          {!lines.length && strangers}
          {lines.length > 0 && (
            <>
              <Answers
                first={first === undefined ? undefined : { said: once ? (first === 1 ? 'Yes' : 'No') : plural(first, 'trip'), wrong: !!word && first !== tested && !(once && first > 1 && tested > 1) }}
                saved={saved} choices={once ? ['Yes', 'No'] : ['1', '2', '3']} pick={(c) => setFirst(c === 'Yes' ? 1 : c === 'No' ? 2 : +c)}
                question={own ? own.question : `${text.trim()}\n\nThe ${inside} is ${v.inside.join(' × ')} inches inside. How many trips do I need?`}
                tested={verdict ? headline(verdict) : once ? 'Packing it…' : 'Loading the van…'}
                note={[verdict && unknown.length ? `Not counting the ${unknown.map((u) => u.name).join(' or ')}.` : '', word ?? (test.running ? `${number(test.tried)} ways tried` : '')].join(' ').trim()}
              />
              {strangers}
              {verdict?.tooBig.map((t) => <p key={t.name}><b>{t.name[0].toUpperCase() + t.name.slice(1)}.</b> {t.why}</p>)}
              {(test.running || (verdict && verdict.versions > 1)) && (
                <Versions total={VERSIONS} done={test.done} yes={verdict && (verdict.byTrips[1] ?? 0)}>
                  {verdict ? <>Some sizes are only roughly known, so it tried {verdict.versions} likely versions. <b>{verdict.byTrips[1] ?? 0} {once ? 'all went in.' : 'went in one trip.'}</b></> : 'Trying other likely sizes…'}
                </Versions>
              )}
              {verdict && !verdict.tooBig.length && (
                <p className="proof">
                  {verdict.clash && <b>The {verdict.clash[0]} and the {verdict.clash[1]} can’t share a {inside}. Side by side, end to end or stacked, they’re too big. </b>}
                  {behind.length > 0 && <b>The most that fits leaves out the {behind.map((p) => p.piece.name).join(' and the ')}. </b>}
                  {verdict.plan.trips.length > 1
                    ? verdict.plan.proven ? !verdict.clash && (once ? 'No way of packing gets it all in at these sizes.' : `Fewer than ${plural(verdict.plan.trips.length, 'trip')} is impossible at these sizes.`) : `Best of ${number(verdict.tried)} ways of loading. A cleverer load may exist.`
                    : `${plural(verdict.tried, 'way')} of loading tried. The one on screen passed every rule.`}
                  {verdict.better && <> A <button type="button" className="link" onClick={() => swap(verdict.better!.id)}>{verdict.better.name.toLowerCase()}</button> takes it all at once.</>}
                </p>
              )}
              {verdict?.tooBig.length ? verdict.better && <p>A <button type="button" className="link" onClick={() => swap(verdict.better!.id)}>{verdict.better.name.toLowerCase()}</button> takes everything in one trip.</p> : null}
              {verdict?.question && (
                <fieldset className="question">
                  <legend>{verdict.question.ask}</legend>
                  <p>This is what the answer depends on most.</p>
                  {verdict.question.answers.map((a, i) => (
                    <button type="button" key={a} onClick={() => change(lines.map((l) => (l.id !== verdict.question!.line ? l : verdict.question!.counts ? { ...l, count: [verdict.question!.counts[i], verdict.question!.counts[i]] } : { ...l, picked: i as 0 | 1 | 2 })))}>{a}</button>
                  ))}
                </fieldset>
              )}
            </>
          )}
        </div>
        {request.home && <p className="proof">You only said {request.home}, so it filled in a usual one. Fix the list below.</p>}
        {lines.length > 0 && <Sizes lines={lines} change={change} />}
      </div>

      <div className="view">
        {trips.length > 1 && (
          <div className="tabs" role="group" aria-label="Trips">
            {trips.map((t, i) => <button type="button" key={i} aria-pressed={i === trip} onClick={() => setTrip(i)}>Trip {i + 1}<small>{plural(t.length, 'piece')}</small></button>)}
          </div>
        )}
        <Stage show={show} />
      </div>
    </>
  )
}
