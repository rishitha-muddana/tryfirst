import { useEffect, useState } from 'react'
import days from '../../bench/days/results.json'
import moving from '../../bench/moving/results.json'
import { dinners, errands, modes, type Mode } from './examples.ts'
import { Own } from './Own.tsx'
import { Space } from './Space.tsx'
import { Time } from './Time.tsx'

const REPO = 'https://github.com/rishitha-muddana/tryfirst'
const move = moving.summary.all, day = days.summary.all
const asked = move.moves + day.questions, held = move.agree + day.agree

const IDEAS: [string, string[]][] = [
  ['Will it fit?', ['A moving van', 'A car trunk', 'A closet or storage unit', 'A suitcase', 'Shelves and pallets']],
  ['Will it be ready in time?', ['Dinner for guests', 'A study plan', 'Getting everyone out of the door', 'Setting up an event', 'A repair with waiting time']],
  ['Will I get there in time?', ['Errands before closing', 'Deliveries', 'Appointments across town', 'A school run', 'A day of sightseeing']],
  ['Can we all share it?', ['One oven', 'One bathroom', 'Two helpers', 'One washer and dryer', 'A meeting room']],
]

export function App() {
  const [mode, setMode] = useState<Mode>('moving')
  // A link such as #film arrives before the page is drawn, so the browser finds nothing to scroll to.
  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) return
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    go()
    void document.fonts.ready.then(go)
  }, [])
  const top = (
    <>
      <h1>Try the answer before you trust it.</h1>
      <p className="intro">AI models answer fast, but they never try the plan. Try First builds a pretend version and tries it there. Moving day is just one example.</p>
      <div className="modes" role="group" aria-label="Kind of question">
        {modes.map((m) => <button type="button" key={m.id} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.name}<small>{m.asks}</small></button>)}
      </div>
    </>
  )
  return (
    <>
      <header>
        <a className="logo" href="./"><span>Try</span> <span>First</span></a>
        <nav><a href="#uses">What it’s for</a><a href="#how">How it works</a><a href="#film">Watch the film</a><a href={REPO}>GitHub</a></nav>
      </header>
      <main>
        <div className="work">
          {mode === 'moving' && <Space key="moving" top={top} />}
          {mode === 'dinner' && <Time key="dinner" top={top} about="dinner" examples={dinners} />}
          {mode === 'errands' && <Time key="errands" top={top} about="errands" examples={errands} />}
          {mode === 'own' && <Own key="own" top={top} />}
        </div>

        <section className="uses" id="uses">
          <h2>One idea, many questions</h2>
          <p>If a plan has limits, it can be tried. These are only some of the questions it can take.</p>
          <div>{IDEAS.map(([q, list]) => <div key={q}><h3>{q}</h3><ul>{list.map((l) => <li key={l}>{l}</li>)}</ul></div>)}</div>
        </section>

        <section className="how" id="how">
          <h2>How it works</h2>
          <ol>
            <li><h3>Your question becomes data</h3><p>What there is, what’s limited and what depends on what. The page does this for moving, cooking and errands. For anything else, an AI model writes it down.</p></li>
            <li><h3>It builds a pretend version</h3><p>A van, a kitchen, a town or a timeline. Then it tries plan after plan. This is ordinary code with real numbers, so it can’t imagine space or time that isn’t there.</p></li>
            <li><h3>A second program checks the plan</h3><p>Nothing overlaps, nothing is late, nobody is in two places at once. If a plan breaks a rule, you never see it.</p></li>
            <li><h3>It tells you how sure it is</h3><p>It tries again with 60 likely sets of sizes or timings. If the answer changes, it asks about the one thing that matters most.</p></li>
          </ol>
        </section>

        <section className="number">
          <p className="big">{held} of {asked}</p>
          <div>
            <h2>How often an AI model’s first answer held up</h2>
            <p>An AI model answered {move.moves} moving questions and {day.questions} dinner and errand questions with no tools. Then every plan was built and checked. {asked - held} answers didn’t hold up. {move.tooFew} promised too few trips, and one said no to a day of errands that does work, in exactly 1 of 120 possible orders.</p>
            <p>Shapes are what trip it up. It adds up the space and forgets that a couch and an armchair can leave a van half empty and still not fit together. With times to add up it did much better, {day.agree} of {day.questions}. <a href={`${REPO}/blob/main/docs/BENCHMARK.md`}>How it was measured</a></p>
          </div>
        </section>

        <section className="film" id="film">
          <h2>The whole idea in under a minute</h2>
          <video controls preload="none" playsInline poster="./film/poster.jpg" src="./film/tryfirst.mp4" />
        </section>

        <section className="tool">
          <h2>Take it with you</h2>
          <p><b>Keep a copy.</b> <a href="./tryfirst.html" download="tryfirst.html">Download the whole page as one file</a>. Double-click it to open it. It works without the internet.</p>
          <p><b>Give it to your AI model.</b> Try First is also a tool that AI apps can call, so your AI model can try a plan before it answers you. <a href={`${REPO}#use-it-with-your-ai-model`}>How to connect it</a></p>
          <p><b>Get the code.</b> It’s free and open source. <a href={`${REPO}#option-3-get-the-code`}>Step-by-step instructions</a></p>
        </section>

        <section className="limits">
          <h2>What it can’t do</h2>
          <p>It can only try things that have limits a computer can check: space, time, travel and sharing. It can’t tell you if a gift is a good one or if a wall looks better in green. Sizes and timings are typical ones until you give yours, so leave a margin when it’s close.</p>
        </section>
      </main>
      <footer><p>Made by <a href="https://github.com/rishitha-muddana">Rishitha Muddana</a>. Van sizes are from U-Haul’s listings. This project isn’t connected to U-Haul.</p></footer>
    </>
  )
}
