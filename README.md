<p align="center">
  <img src="public/icon.svg" width="84" alt="">
</p>

<h1 align="center">Try First</h1>

<p align="center">
  <b>Gives any AI model a new ability: trying its answer before you trust it.</b><br>
  It builds a small pretend version of your plan, runs it, and tells you if it really works.
</p>

<p align="center">
  <a href="https://rishitha-muddana.github.io/tryfirst/"><img alt="Try it live" src="https://img.shields.io/badge/Try_it_live-nothing_to_install-ffd02e?style=for-the-badge&labelColor=161f42"></a>
  <a href="https://rishitha-muddana.github.io/tryfirst/tryfirst.html"><img alt="Download: one file, works offline" src="https://img.shields.io/badge/Download-one_file-27439b?style=for-the-badge&labelColor=161f42"></a>
</p>

<p align="center">
  <a href="#what-is-it">What is it?</a> ·
  <a href="#what-can-it-try">What can it try?</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#give-it-to-your-ai-model">Give it to your AI model</a> ·
  <a href="#does-it-help">Does it help?</a> ·
  <a href="#test-your-own-ai-model">Test your own model</a> ·
  <a href="#how-it-works">How it works</a>
</p>

<p align="center">
  <a href="https://github.com/rishitha-muddana/tryfirst/actions/workflows/checks.yml"><img alt="Checks" src="https://github.com/rishitha-muddana/tryfirst/actions/workflows/checks.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-27439b"></a>
  <img alt="Node 22 or later" src="https://img.shields.io/badge/node-22%2B-161f42">
</p>

<p align="center">
  <a href="https://rishitha-muddana.github.io/tryfirst/#film"><img src="docs/images/demo.gif" width="880" alt="A new ability for any AI model: it tries the plan before you trust the answer. A pretend van, kitchen and town. An AI model says a move takes one trip. Try First loads a pretend van and the armchair won’t go beside, behind or on top of the couch. Then it tries a dinner and a round of errands."></a>
</p>

<p align="center"><a href="https://rishitha-muddana.github.io/tryfirst/#film"><b>Watch the film</b></a> (55 seconds, with sound)</p>

## What is it?

Ask an AI model if your furniture will fit in one trip, or if dinner will be ready by 7, and it answers straight away. It sounds sure. But it never tried the plan.

**Try First tries it.** It turns the question into a small pretend version with real numbers, tries plan after plan, and checks every rule. You get:

- **a tested answer**, not a guess
- **the reason**, when the answer is no
- **what would work instead**, such as a bigger truck or a second oven
- **the plan itself**, step by step
- **how sure it is**, when you only gave rough numbers

## What can it try?

Any plan with limits a computer can check: space, time, travel, and things people have to share. The page comes with three kinds ready to use, and a fourth for everything else.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/moving.png" alt="A pretend cargo van, loaded, with an armchair left outside. First answer: 1 trip, crossed out. Tested answer: No. Two trips."><br><b>Moving day.</b> Will it all fit in one trip?</td>
<td width="50%" valign="top"><img src="docs/images/dinner.png" alt="A pretend kitchen at 5:14 pm with a chicken in the oven and a pie being made. Tested answer: No. 7:16 pm at the soonest."><br><b>Cooking dinner.</b> Five dishes and one oven. Ready by 7?</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/errands.png" alt="A pretend town with a van driving between shops. First answer: No, crossed out. Tested answer: Yes, just. Done by 4:20 pm."><br><b>Running errands.</b> Five stops. Home by 4:20?</td>
<td valign="top"><img src="docs/images/own.png" alt="A chart of four people sharing one bathroom and a kitchen. Tested answer: Almost certainly."><br><b>Your own question.</b> One bathroom, four people, one bus to catch.</td>
</tr>
</table>

More questions it can take:

| Will it fit? | Will it be ready? | Will I get there? | Can we share it? |
| --- | --- | --- | --- |
| A car trunk | Laundry | Deliveries | One bathroom |
| A closet or storage unit | Setting up an event | Appointments across town | One washer and dryer |
| A suitcase | A study plan | A day of sightseeing | Two helpers |

**It can’t try opinions.** It won’t tell you if a gift is a good one or which color looks better.

## An example

Ask an AI model if a couch, an armchair, a mattress, a rug and five boxes will fit in a cargo van. It says yes, one trip.

That sounds right, because together they fill only 59% of the van. But beside the couch, the armchair is 5 inches too wide. Behind it, 10 inches too long. On top, 16 inches too tall. You need two trips, and you’d find that out on moving day.

It works the other way too. Asked about five errands in one afternoon, the AI model said no. Try First found that exactly 1 of the 120 possible orders gets you home in time.

## Get started

Pick the one that suits you.

| | Best for | You need |
| --- | --- | --- |
| [**1. Try it in your browser**](#option-1-try-it-in-your-browser) | Seeing what it does | Nothing |
| [**2. Download one file**](#option-2-download-one-file) | Keeping a copy, working offline | Nothing |
| [**3. Get the code**](#option-3-get-the-code) | Changing it, testing AI models, connecting it to AI apps | Node.js |

### Option 1: Try it in your browser

**[Open the live page →](https://rishitha-muddana.github.io/tryfirst/)**

Nothing to install and no account. Everything runs in your browser, and what you type stays there.

### Option 2: Download one file

1. Open the [one-file version](https://rishitha-muddana.github.io/tryfirst/tryfirst.html).
2. Save it with <kbd>Ctrl</kbd> + <kbd>S</kbd>, or <kbd>Cmd</kbd> + <kbd>S</kbd> on a Mac. If you’re asked for a format, choose “HTML only” or “Page Source”.
3. Double-click the saved file. It works without the internet, except for the film.

### Option 3: Get the code

**Before you start,** install [Node.js](https://nodejs.org) 22 or later. To check what you have, run `node --version`.

**Step 1. Download the project.** With Git:

```sh
git clone https://github.com/rishitha-muddana/tryfirst.git
```

No Git? [Download the ZIP](https://github.com/rishitha-muddana/tryfirst/archive/refs/heads/main.zip) and unzip it. The folder is then called `tryfirst-main`.

**Step 2. Open a terminal in the folder.**

```sh
cd tryfirst
```

**Step 3. Install what it needs.** Only once.

```sh
npm install
```

**Step 4. Start it.**

```sh
npm run dev
```

**Step 5. Open the address it shows,** usually <http://localhost:5173>. You should see the loaded van. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> in the terminal to stop.

**Or skip the page and ask in the terminal:**

```sh
npm run try -- "roast chicken, mashed potatoes and a pie, one oven, start at 4, ready by 7"
npm run try -- "a couch, a queen bed and about 20 boxes, 10 ft truck"
npm run try -- examples/laundry-night.json
```

<details>
<summary><b>All the commands</b></summary>

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the page on your computer |
| `npm run build` | Builds the finished page into `dist/`, with the one-file version |
| `npm run preview` | Shows the finished page |
| `npm run try -- "…"` | Tries a question in the terminal |
| `npm run mcp` | Runs the tool that AI apps connect to |
| `npm test` | Runs the unit tests |
| `npm run test:page` | Runs the browser tests |
| `npm run bench:ask` | Puts the 100 questions to your own AI model |
| `npm run bench` | Scores the answers |
| `npm run film` | Renders the film again |

</details>

<details>
<summary><b>If something goes wrong</b></summary>

| You see | Try |
| --- | --- |
| `node: command not found` | Install [Node.js](https://nodejs.org), then open a new terminal |
| `Unsupported engine` | Your Node.js is older than 22. Install a newer one |
| `Missing script: "dev"` or `Could not read package.json` | You’re not in the project folder. Do step 2 again |
| The port is already in use | It picks the next free one. Use the address it shows |

Still stuck? [Open an issue](https://github.com/rishitha-muddana/tryfirst/issues/new/choose) and paste the message.

</details>

## Give it to your AI model

There are three ways, from easiest to most built in. The first needs nothing installed. The other two need [the code](#option-3-get-the-code).

**1. Copy and paste.** On the live page, open “Your own question” and write it. Copy it into any AI model, then paste the reply back. The AI model writes your question down as data, and the page tries it.

**2. As a tool it can call.** Many AI apps can connect to tools through [MCP](https://modelcontextprotocol.io). Add this to the app’s MCP settings, with your own path:

```json
{
  "mcpServers": {
    "tryfirst": {
      "command": "npm",
      "args": ["--prefix", "/path/to/tryfirst", "run", "-s", "mcp"]
    }
  }
}
```

The AI model then has a tool called `try_first`. Ask it something like “Can I cook all this by 7?” and it can try the plan before it answers.

**3. From your terminal, with your own model.** Copy [`.env.example`](.env.example) to `.env` and point it at any service that speaks the OpenAI chat format. A free local one through [Ollama](https://ollama.com) works too. Then ask anything:

```sh
npm run try -- "Three of us have to set up 80 chairs, a stage and the lights by 6. Can we?"
```

### What a question looks like as data

You never have to write this yourself, but you can. This is most of [`examples/laundry-night.json`](examples/laundry-night.json):

```json
{
  "kind": "time",
  "question": "Four loads of laundry, one washer and one dryer. If I start at 5, is it all folded by 9?",
  "start": "5:00 pm",
  "by": "9:00 pm",
  "share": { "washer": 1, "dryer": 1, "you": 1 },
  "steps": [
    { "name": "Wash the whites", "minutes": [35, 45], "uses": ["washer"] },
    { "name": "Dry the whites", "minutes": [45, 55], "uses": ["dryer"], "after": ["Wash the whites"] },
    { "name": "Fold the whites", "minutes": [10, 15], "uses": ["you"], "after": ["Dry the whites"] }
  ]
}
```

With all four loads in, the tested answer is no, 9:16 pm at the soonest. Starting at 4:35 would do it, or a second dryer.

There are two shapes: `"time"` for anything with steps, and `"space"` for anything that has to fit. The full format is in [`src/world.ts`](src/world.ts), and [`examples/`](examples) has one of each and more.

## Does it help?

An AI model answered 100 questions with no tools. Then every plan was built and checked.

| Questions | Asked | First answer held up |
| --- | ---: | ---: |
| Moving | 60 | 53 |
| Cooking dinner | 20 | 20 |
| Running errands | 20 | 19 |

**92 of 100 first answers held up.** The 8 that didn’t:

- **7 moves promised too few trips.** The AI model adds up the space and forgets the shapes. When a van is between half full and full, that goes wrong about 1 time in 6. One of the 7 is proven impossible. For the others, more than 30,000 loadings each found no way to do it, which is strong evidence but not proof.
- **1 round of errands was called impossible** when one order works.

So the gain depends on the question. With exact minutes to add up, the AI model did well. Shapes are where trying first matters most. [How it was measured, which model, and what could be wrong with it](docs/BENCHMARK.md).

### Test your own AI model

Curious how yours does? Put the same 100 questions to it and get its score. It works with Opus, Sol, Terra, Luna, a free local model, or any other that speaks the OpenAI chat format.

1. Copy [`.env.example`](.env.example) to `.env`, then fill in the address, the model’s name and your key.
2. `npm run bench:ask` asks the questions and saves the first answers.
3. `npm run bench` builds every plan and shows how many held up.

Hosted models charge your own account for the 100 questions. Your key stays in `.env` on your computer, and Git ignores that file. Found something interesting? [Share your model’s score](https://github.com/rishitha-muddana/tryfirst/issues/new/choose).

## How it works

1. **Your question becomes data.** What there is, what’s limited, and what depends on what. The page does this itself for moving, cooking and errands. For anything else, an AI model writes it down.
2. **It builds a pretend version** and tries plan after plan in it.
3. **A second program checks the plan** against every rule, from scratch.
4. **It tells you how sure it is,** by trying again with 60 likely sets of sizes or timings.

```mermaid
flowchart LR
  A([Your question]) --> B[Turn it into data]
  M([Any AI model]) --> B
  B --> S[Space: try many<br>ways to pack]
  B --> T[Time: try many<br>orders of steps]
  S --> D[Check every rule<br>from scratch]
  T --> D
  D --> E[Try 60 likely sets<br>of numbers]
  E --> F([Answer, reason, plan,<br>and how sure])
  E -->|one number decides it| Q{{Ask about it}}
  Q --> B
```

Some choices that matter:

- **The AI model is never the judge.** It’s good at understanding a question, so it can write one down. Whether the plan works is decided by ordinary code with real numbers.
- **The planner doesn’t grade its own work.** The checkers ([space](src/space/check.ts), [time](src/time/check.ts)) share no search code with the planners. A plan that breaks a rule never reaches the screen.
- **“Impossible” and “I couldn’t find a way” are different.** It says no only when it can show that nothing better exists. Otherwise it says it’s the best it found.
- **The same question always gets the same answer.** The randomness is seeded.

### Project map

| Path | What’s there |
| --- | --- |
| [`src/world.ts`](src/world.ts) | The format for any question, and the way in for AI models |
| [`src/space/`](src/space) | Will it fit? Reading words, packing, checking, and how sure to be |
| [`src/time/`](src/time) | Will it be done in time? The same parts, for steps, sharing and travel |
| [`src/draw/`](src/draw) | The van, kitchen, town and charts, drawn on a plain canvas |
| [`src/app/`](src/app) | The page |
| [`scripts/`](scripts) | The terminal command, the tool for AI apps, the one-file version and the film renderer |
| [`examples/`](examples) | Questions written as data |
| [`bench/`](bench) | The 100 questions, the first answers and the results |
| [`film/`](film) | The film, drawn by the same code. [How it’s made](docs/FILM.md) |

[Where the sizes and timings come from, and the packing rules](docs/NUMBERS.md).

**Built with** TypeScript, React, Vite, Vitest and Playwright. The two engines have no dependencies.

## Tests

```sh
npm test                                          # engines, words, format and the tool for AI apps
npx playwright install chromium
npm run build && npm run test:page                # the page in a real browser
```

There are 100 unit tests and 15 browser tests. One takes 120 small random days, tries every possible start time for every step, and confirms the planner is never beaten when it says it can’t be. Another packs 150 random moves and checks that no rule is ever broken. The browser tests include automated accessibility checks on a laptop and a phone. If the benchmark changes and this page doesn’t, a test fails.

## What it can’t know

- **It only knows what the question says.** If an AI model writes your question down wrong, the answer is for the wrong question. The page shows everything it assumed, so check that first.
- **Sizes and timings are typical, not yours.** For a close call, measure the big things and leave a margin.
- **Packing treats everything as a box.** It misses tricks like leaning a couch diagonally, and it doesn’t check doors or stairs.
- **Days go exactly to plan.** Nobody burns the pie. Driving times don’t change with traffic.
- **Up to 40 steps or 150 things.** The ready-made readers understand English only.

## Contributing

Ideas, bugs and new examples are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) shows how to add a dish, a stop, a piece of furniture or a whole new example. Most need only a few lines.

## License

[MIT](LICENSE). Vehicle sizes are from U-Haul’s public listings. This project isn’t connected to U-Haul.

Built by [Rishitha Muddana](https://github.com/rishitha-muddana).
