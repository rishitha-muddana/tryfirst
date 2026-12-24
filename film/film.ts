import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '@fontsource/permanent-marker/400.css'
import dayResults from '../bench/days/results.json'
import moveResults from '../bench/moving/results.json'
import { dinners, errands, moves } from '../src/app/examples.ts'
import { block, drawBlanket, drawPieces, drawVan, drawVanFront, frame, project, type Actor, type Camera } from '../src/draw/iso.ts'
import { drawKitchen, kitchenCamera } from '../src/draw/kitchen.ts'
import { drawLanes } from '../src/draw/lanes.ts'
import { drawTown, townCamera } from '../src/draw/town.ts'
import { random } from '../src/random.ts'
import { headline, judge, pieces } from '../src/space/judge.ts'
import { pack } from '../src/space/pack.ts'
import { read } from '../src/space/read.ts'
import type { Load, Turn, Vehicle } from '../src/space/types.ts'
import { vehicle } from '../src/space/vehicles.ts'
import { problems } from '../src/time/check.ts'
import { clock, judge as judgeDay } from '../src/time/judge.ts'
import { read as readDay } from '../src/time/read.ts'
import type { Day, Step } from '../src/time/types.ts'
import T from './timeline.json'

/* ---- The facts. All worked out by the engine or read from the benchmark. ---- */

const W = 1920, H = 1080
const van = vehicle('van')
const example = moves[0]
const lines = read(example.text).lines
const live = judge(lines, van)
const things = pieces(lines)
const couch = things.find((p) => p.kind === 'couch')!, armchair = things.find((p) => p.kind === 'armchair')!
const inVan: Load = live.plan.trips[0]
const firsts = [...moveResults.rows.map((r) => r.first === r.found), ...dayResults.rows.map((r) => r.first === r.found)]
const asked = firsts.length, held = firsts.filter(Boolean).length

const SAID = 'a loveseat, a full bed, a desk, a TV and about 15 boxes'
const said = read(SAID)
const roughly = judge(said.lines, van)
const r = random(12)
const versions: Load[] = Array.from({ length: 13 }, () => {
  const at = new Map(said.lines.map((l) => [l.id, r() + r()]))
  return pack(pieces(said.lines, (l) => at.get(l.id)!, (l) => l.count[0] + Math.floor(r() * (l.count[1] - l.count[0] + 1))), van, { tries: 60, seed: 2 }).trips[0]
})

const dinner = judgeDay(readDay(dinners[0].text)!.sketch)
const second = dinner.fixes.find((f) => f.kind === 'more' && f.text.includes('oven'))!
const route = judgeDay(errands[0].sketch!)
/** Every order the errands could be done in, and how many of them get home in time. */
const orders = (() => {
  const mix = (xs: readonly Step[]): Step[][] => (xs.length ? xs.flatMap((x, i) => mix([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest])) : [[]])
  const works = (order: Step[], day: Day) => {
    let where = day.from!, now = day.start
    const slots = order.map((step) => { const start = now + day.travel(where, step.place!); now = start + step.minutes; where = step.place!; return { step, start, end: now } })
    return now + day.travel(where, day.to!) <= day.by! && !problems(slots, day).length
  }
  const all = mix(route.day.steps)
  return { all: all.length, work: all.filter((o) => works(o, route.day)).length }
})()

/** Three ways to add the armchair, each with the side it breaks through and by how much. */
const [cl, cw, ch] = couch.size, [al, , ah] = armchair.size
const tries: { ask: string; end: [number, number, number]; turn: Turn; axis: 0 | 1 | 2; over: number; word: string }[] = [
  { ask: 'Beside the couch?', end: [30, cw, 0], turn: [1, 0, 2], axis: 1, over: cw + al - van.inside[1], word: 'wide' },
  { ask: 'Behind the couch?', end: [cl, 10, 0], turn: [0, 1, 2], axis: 0, over: cl + al - van.inside[0], word: 'long' },
  { ask: 'On top?', end: [26, 1, ch], turn: [0, 1, 2], axis: 2, over: ch + ah - van.inside[2], word: 'tall' },
]
const RULES = ['Nothing sticks out', 'Nothing overlaps', 'Nothing floats in the air', 'A fridge stays upright', 'Nothing sits on the TV', 'There’s a clear way to the door']
const QUESTIONS = ['Will it fit in the trunk?', 'One bathroom, four people?', 'Is the laundry done by 9?', 'Can we set up by noon?', 'Is the closet big enough?', 'Can I see it all in a day?']

/* ---- Drawing helpers ---- */

const canvas = document.createElement('canvas')
canvas.width = W; canvas.height = H
document.body.append(canvas)
const ctx = canvas.getContext('2d')!

const INK = '#161f42', TAPE = '#ffd02e', PALE = '#cdd7fb', RED = '#e2412c', DEEP = '#1c3178'
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const soft = (k: number) => k * k * k * (k * (6 * k - 15) + 10)
const out = (k: number) => 1 - (1 - k) ** 4
const go = (t: number, at: number, d = 0.5) => clamp((t - at) / d)
const during = (t: number, [from, to]: number[]) => t >= from && t < to

interface Type { size: number; color?: string; weight?: number; align?: CanvasTextAlign; display?: boolean; stretch?: CanvasFontStretch; alpha?: number; max?: number }
function write(s: string, x: number, y: number, { size, color = '#fff', weight = 500, align = 'left', display = false, stretch = 'condensed', alpha = 1, max }: Type) {
  if (alpha <= 0) return 0
  // Setting the font resets how wide the letters are, so that always comes second.
  const face = (n: number) => { ctx.font = display ? `800 ${n}px "Anybody Variable"` : `${weight} ${n}px "Atkinson Hyperlegible Next Variable"`; ctx.fontStretch = display ? stretch : 'normal' }
  ctx.save()
  face(size)
  if (max) { const w = ctx.measureText(s).width; if (w > max) face((size * max) / w) }
  ctx.globalAlpha *= alpha
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'
  ctx.fillText(s, x, y)
  const w = ctx.measureText(s).width
  ctx.restore()
  return w
}
function panel(x: number, y: number, w: number, h: number, fill: string, radius: number | number[] = 16, line?: string, width = 4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius)
  ctx.fillStyle = fill; ctx.fill()
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke() }
}
const faded = (alpha: number, draw: () => void) => { if (alpha <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(alpha); draw(); ctx.restore() }

/** The sentence being explained, and one supporting line. They stay put while their picture is up. */
function say(t: number, [from, to]: number[], line: string, sub?: { text: string; at?: number; color?: string }) {
  if (!during(t, [from, to])) return
  const k = Math.min(soft(go(t, from, 0.3)), 1 - soft(go(t, to - 0.25, 0.25)))
  write(line, W / 2, 142 + (1 - out(go(t, from, 0.45))) * 24, { size: 88, display: true, align: 'center', alpha: k, max: 1720 })
  if (sub) {
    const at = sub.at ?? from + 0.6
    write(sub.text, W / 2, 216 + (1 - out(go(t, at, 0.4))) * 14, { size: 46, color: sub.color ?? PALE, align: 'center', alpha: Math.min(k, soft(go(t, at, 0.35))), max: 1720 })
  }
}

/** Where we are in the story, along the bottom. */
function chapters(t: number) {
  const all = T.chapters, last = T.end
  const alpha = Math.min(soft(go(t, all[0].from, 0.5)), 1 - soft(go(t, last - 0.3, 0.3)))
  if (alpha <= 0) return
  const w = 264, gap = 24, x0 = (W - all.length * w - (all.length - 1) * gap) / 2
  faded(alpha, () => all.forEach(({ name, from }, i) => {
    const to = all[i + 1]?.from ?? last, x = x0 + i * (w + gap), here = t >= from && t < to
    write(name, x, 1022, { size: 27, color: here ? '#fff' : '#a9b8ee', weight: here ? 700 : 400 })
    panel(x, 1038, w, 7, DEEP, 4)
    const done = clamp((t - from) / (to - from))
    if (done > 0) panel(x, 1038, Math.max(7, w * done), 7, here ? TAPE : '#a9b8ee', 4)
  }))
}

/* ---- The van and what stands around it ---- */

const TOP = 256, BOTTOM = 986, G = -22
const boxesOut = things.filter((p) => p.kind === 'box')
const L = van.inside[0], wide_ = van.inside[1]
const spots = [couch, armchair, ...things.filter((p) => p !== couch && p !== armchair)].map((piece) => {
  const i = boxesOut.indexOf(piece)
  const at: [number, number, number] = piece === couch ? [L + 34, 18, G] : piece === armchair ? [L + 30, -36, G]
    : piece.kind === 'queen mattress' ? [L - 6, -118, G] : piece.kind === 'rug' ? [L - 40, wide_ + 62, G] : [16 + (i % 3) * 22, wide_ + 46 + Math.floor(i / 3) * 22, G]
  return { piece, at }
})
const spotOf = new Map(spots.map((s) => [s.piece, s.at]))

/** Fits the van and some of the pieces around it into an area of the screen. */
function around(some: typeof spots, area = [90, TOP, W - 90, BOTTOM]): Camera {
  const o = { x: 0, y: 0, scale: 1 }
  const pts = [[-52, 67, -22], [-38, 4, 56], [L, wide_, -30], [L, 0, 56], ...some.flatMap(({ piece: { size }, at }) => [[at[0], at[1] + size[1], at[2]], [at[0] + size[0], at[1], at[2]], [at[0] + size[0], at[1] + size[1], at[2]], [at[0], at[1], at[2] + size[2]]])].map(([x, y, z]) => project(o, x, y, z))
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = Math.min((area[2] - area[0]) / (x1 - x0), (area[3] - area[1] - 14) / (y1 - y0))
  return { scale, x: (area[0] + area[2]) / 2 - ((x0 + x1) / 2) * scale, y: (area[1] + area[3]) / 2 - ((y0 + y1) / 2) * scale }
}
const cameraFor = (v: Vehicle, area = [90, TOP, W - 90, BOTTOM]): Camera => { const c = frame(v, area[2] - area[0], area[3] - area[1], { pad: 0.015 }); return { ...c, x: c.x + area[0], y: c.y + area[1] } }
const blend = (a: Camera, b: Camera, k: number): Camera => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), scale: mix(a.scale, b.scale, k) })
const pair = around(spots.slice(0, 2)), near = around(spots.slice(1, 2))
const right = cameraFor(van, [860, TOP, W - 70, 950]), alone = cameraFor(van, [420, TOP, W - 90, 950])

function ghost(c: Camera, [x0, y0, z0, x1, y1, z1]: number[], color: string, alpha: number) {
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  faded(alpha, () => {
    for (const [f, light] of [[[q(x0, y1, z0), q(x1, y1, z0), q(x1, y1, z1), q(x0, y1, z1)], 0], [[q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)], -1], [[q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], 1]] as const) {
      ctx.beginPath(); f.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath()
      ctx.fillStyle = color; ctx.fill()
      ctx.fillStyle = light > 0 ? 'rgba(255,255,255,.28)' : light < 0 ? 'rgba(20,28,80,.18)' : 'rgba(0,0,0,0)'; ctx.fill()
    }
  })
}
function scene(c: Camera, v: Vehicle, inside: Actor[], outside: Actor[] = [], between?: () => void) {
  drawVan(ctx, c, v); drawPieces(ctx, c, inside); between?.(); drawVanFront(ctx, c, v); drawPieces(ctx, c, outside)
}
/* ---- Scenes ---- */

function logo(t: number, at: number, y: number) {
  const k = out(go(t, at, 0.5)), open = soft(go(t, at + 0.25, 0.55))
  const size = 200
  ctx.save()
  ctx.font = `800 ${size}px "Anybody Variable"`
  ctx.fontStretch = 'extra-condensed'; const one = ctx.measureText('Try').width
  ctx.fontStretch = 'ultra-expanded'; const trip = ctx.measureText('First').width
  ctx.restore()
  const x = (W - one - trip - 140) / 2, w = (trip + 90) * mix(0.12, 1, open)
  faded(k, () => {
    panel(x + one + 50, y - 196, w, 262, TAPE)
    ctx.save(); ctx.beginPath(); ctx.rect(x + one + 50, y - 210, w, 300); ctx.clip()
    write('First', x + one + 94, y, { size, display: true, stretch: 'ultra-expanded', color: INK })
    ctx.restore()
    write('Try', x, y, { size, display: true, stretch: 'extra-condensed' })
  })
}
const pop = (k: number) => (k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2)
function opening(t: number) {
  logo(t, T.logo, 560)
  write('Try the answer before you trust it.', W / 2, 736 + (1 - out(go(t, T.logo + 0.7, 0.4))) * 16, { size: 60, align: 'center', alpha: soft(go(t, T.logo + 0.7, 0.3)) })
}

/** Three pretend places side by side, all running. */
function places(t: number) {
  const now = t - T.minis[0]
  const minis: [string, () => void][] = [
    ['Will it fit?', () => {
      const c = cameraFor(van, [70, 330, 630, 830]), n = now * 2.6
      const inside = inVan.flatMap((p, index): Actor[] => { const k = clamp(n - index); return k <= 0 ? [] : [{ ...p, index, alpha: clamp(k * 3), at: [p.at[0] + (1 - out(k)) * 90, p.at[1], p.at[2]] }] })
      scene(c, van, inside)
    }],
    ['Will it be ready?', () => drawKitchen(ctx, kitchenCamera(dinner.day, 690, 330, 540, 500), dinner.plan, dinner.day, 1010 + now * 24, { size: 22 })],
    ['Will I get there in time?', () => drawTown(ctx, townCamera(1270, 350, 600, 470), route.plan, route.day, 812 + now * 20, { tags: false })],
  ]
  minis.forEach(([ask, paint], i) => {
    const k = go(t, T.minis[i], 0.45), x = 350 + i * 610
    if (k <= 0) return
    const s = pop(k)
    ctx.save(); ctx.translate(x, 580); ctx.scale(s, s); ctx.translate(-x, -580); paint(); ctx.restore()
    write(ask, x, 920, { size: 48, weight: 700, align: 'center', color: TAPE, alpha: soft(go(t, T.minis[i] + 0.2, 0.3)) })
  })
}

function chat(t: number) {
  const bubble = (at: number, x: number, y: number, w: number, h: number, mine: boolean, draw: () => void) => {
    const k = out(go(t, at, 0.4))
    faded(k, () => { ctx.translate(0, (1 - k) * 30); panel(x, y, w, h, mine ? '#fff' : INK, mine ? [28, 28, 6, 28] : [28, 28, 28, 6]); draw() })
  }
  bubble(T.question, 640, 330, 960, 210, true, () => {
    write('A couch, an armchair, a mattress, a rug', 690, 412, { size: 46, color: INK })
    write('and 5 boxes. One trip in a cargo van?', 690, 482, { size: 46, color: INK })
  })
  write('You', 1600, 584, { size: 32, color: PALE, align: 'right', alpha: soft(go(t, T.question + 0.2, 0.3)) })
  const answered = t >= T.reply
  bubble(T.typing, 320, 640, answered ? 560 : 220, answered ? 190 : 130, false, () => {
    if (!answered) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(385 + i * 45, 705 - Math.max(0, Math.sin(t * 7 - i * 0.8)) * 12, 11, 0, 7); ctx.fillStyle = PALE; ctx.fill() }
    else write(example.first === 1 ? 'Yes, 1 trip.' : `${example.first} trips.`, 372, 768, { size: 96, display: true, alpha: soft(go(t, T.reply, 0.25)) })
  })
  write('AI model', 320, answered ? 874 : 814, { size: 32, color: PALE, alpha: soft(go(t, T.typing + 0.2, 0.3)) })
}

function sizes(t: number) {
  lines.forEach((l, i) => {
    const k = out(go(t, T.measure[i], 0.45))
    if (k <= 0) return
    const piece = things.find((p) => p.group === l.id)!, [a, b, h] = piece.size
    const x = 232 + i * 364, scale = 2.45
    const c: Camera = { scale, x: x - ((a - b) / 2) * 0.866 * scale, y: 620 - ((a + b) / 4 - h / 2) * scale - (1 - k) * 60 }
    faded(k, () => {
      const n = l.count[0]
      drawPieces(ctx, c, Array.from({ length: Math.min(n, 3) }, (_, j) => ({ piece, index: j + 7, turn: [0, 1, 2] as Turn, at: (n > 1 ? [[0, -12, 0], [0, 12, 0], [0, 0, h]][j] : [0, 0, 0]) as [number, number, number] })))
      write(n > 1 ? `${n} ${l.plural}` : l.name, x, 858, { size: 40, align: 'center', weight: 700 })
      write(piece.size.map(Math.round).join(' × '), x, 912, { size: 38, align: 'center', color: TAPE, alpha: soft(go(t, T.measure[i] + 0.25, 0.3)) })
    })
  })
}

function loading(t: number) {
  const m = soft(go(t, T.couch - 0.6, 0.6)), at = spotOf.get(couch)!, home = spotOf.get(armchair)!
  const sofa: Actor = { piece: couch, index: 0, turn: [0, 1, 2], at: [mix(at[0], 0, m), mix(at[1], 0, clamp(m * 3)), mix(at[2], 0, clamp(m * 3))] }
  const chair: Actor = { piece: armchair, index: 1, turn: [0, 1, 2], at: home }
  if (t < T.tries[0]) return scene(blend(pair, near, soft(go(t, T.couch - 0.5, 0.9))), van, m > 0.12 ? [sofa] : [], m > 0.12 ? [chair] : [sofa, chair])

  // After the last try the armchair stays outside until the next scene.
  const next = tries.findIndex((_, i) => t < T.tries[i] + 1.5), i = next < 0 ? tries.length - 1 : next
  const a = tries[i], start = T.tries[i], hit = start + T.hit
  const k = soft(go(t, start, T.hit)) * (1 - soft(go(t, start + T.back, 0.3)))
  const pos: [number, number, number] = [mix(home[0], a.end[0], k), mix(home[1], a.end[1], clamp(k * 4.5)), mix(home[2], a.end[2], clamp(k * 4.5))]
  if (t > hit) pos[a.axis] += Math.sin((t - hit) * 60) * Math.exp(-(t - hit) * 11) * 5
  const mover: Actor = { ...chair, at: pos, turn: k > 0.02 ? a.turn : [0, 1, 2] }
  const isIn = k > 0.24
  scene(near, van, isIn ? [sofa, mover] : [sofa], isIn ? [] : [mover])
  const red = t > hit ? Math.min(1, (t - hit) / 0.08) * (1 - go(t, start + T.back - 0.05, 0.12)) : 0
  if (red > 0) {
    const size = [0, 1, 2].map((x) => armchair.size[a.turn[x]])
    const lo = [...pos], hi = pos.map((p, x) => p + size[x])
    lo[a.axis] = van.inside[a.axis]
    ghost(near, [...lo, ...hi], '#f0331b', 0.9 * red)
  }
}

function tick(x: number, y: number, k: number) {
  panel(x, y, 56, 56, k > 0 ? TAPE : DEEP, 12)
  if (k <= 0) return
  ctx.beginPath(); ctx.moveTo(x + 13, y + 29)
  ctx.lineTo(mix(x + 13, x + 24, clamp(k * 2)), mix(y + 29, y + 41, clamp(k * 2)))
  if (k > 0.5) ctx.lineTo(mix(x + 24, x + 44, k * 2 - 1), mix(y + 41, y + 16, k * 2 - 1))
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke()
}
function rules(t: number) {
  scene(right, van, inVan.map((p, index) => ({ ...p, index })))
  RULES.forEach((rule, i) => {
    const y = 330 + i * 102, k = out(go(t, T.ticks[i], 0.35))
    tick(130, y, k)
    write(rule, 214, y + 43, { size: 46, color: k > 0 ? '#fff' : '#a9b8ee' })
  })
}

function rough(t: number) {
  const n = go(t, T.count[0], T.count[1] - T.count[0]), done = Math.floor(n * 60), yes = roughly.byTrips[1] ?? 0
  scene(alone, van, versions[Math.min(versions.length - 1, Math.floor(n * versions.length))].map((p, index) => ({ ...p, index })))
  for (let i = 0; i < 60; i++) panel(130 + (i % 6) * 62, 330 + Math.floor(i / 6) * 62, 50, 50, i < done ? (i < yes ? TAPE : RED) : DEEP, 9)
}

function card(t: number) {
  const k = out(go(t, T.answer[0] + 0.1, 0.5)), x = 310, y = 300, w = 1300
  faded(k, () => {
    ctx.translate(0, (1 - k) * 40)
    panel(x, y, w, 330, '#fff', 20); panel(x + 500, y, w - 500, 330, INK, [0, 20, 20, 0])
    write('First answer', x + 50, y + 82, { size: 42, color: INK })
    const one = write(`${example.first} trip`, x + 50, y + 196, { size: 110, display: true, color: INK })
    write('From the AI model', x + 50, y + 272, { size: 38, color: '#55608a' })
    const cut = soft(go(t, T.cross, 0.3))
    if (cut > 0) panel(x + 42, y + 152, (one + 16) * cut, 14, RED, 7)
    faded(soft(go(t, T.tested, 0.3)), () => {
      write('Tested answer', x + 550, y + 82, { size: 42 })
      write(headline(live), x + 550, y + 196, { size: 110, display: true, max: w - 600 })
      write('From loading the van', x + 550, y + 272, { size: 38, color: PALE })
    })
  })
  const fix = out(go(t, T.fix, 0.4))
  if (live.clash && live.better) faded(fix, () => {
    ctx.translate(0, (1 - fix) * 30)
    panel(x, y + 366, w, 216, '#fff', 20)
    write(`The ${live.clash![0]} and the ${live.clash![1]} can’t share a cargo van.`, x + 50, y + 454, { size: 52, color: INK, weight: 700, max: w - 100 })
    write(`A ${live.better!.name} takes it all in one trip.`, x + 50, y + 532, { size: 52, color: INK, max: w - 100 })
  })
}

function kitchen(t: number) {
  const { plan, day } = dinner, now = mix(day.start, plan.finish, go(t, T.cooking[0], T.cooking[1] - T.cooking[0]))
  drawKitchen(ctx, kitchenCamera(day, 640, 250, 760, 460), plan, day, now, { size: 24 })
  write(clock(now), 130, 420, { size: 110, display: true })
  drawLanes(ctx, { x: 130, y: 712, w: W - 260, h: 256 }, plan, day, { now, font: 24, names: 150 })
}
function town(t: number) {
  const { plan, day } = route, now = mix(day.start, plan.finish, go(t, T.driving[0], T.driving[1] - T.driving[0]))
  drawTown(ctx, townCamera(480, 262, 1200, 610), plan, day, now, { size: 23 })
  write(clock(now), 130, 420, { size: 110, display: true })
  drawLanes(ctx, { x: 130, y: 872, w: W - 260, h: 98 }, plan, day, { now, font: 24, names: 100 })
}

/** Questions from everywhere, landing like boxes. */
function questions(t: number) {
  QUESTIONS.forEach((words, i) => {
    const k = go(t, T.tiles[i], 0.35), w = 760, h = 176, x = 180 + (i % 2) * (w + 40), y = 300 + Math.floor(i / 2) * (h + 34)
    if (k <= 0) return
    const s = pop(k)
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2)
    panel(0, 0, w, h, '#fff', 18); panel(0, 0, 22, h, [TAPE, '#ef6a52', '#3fae78', '#9a83ee', '#2fb3b3', '#e0679d'][i], [18, 0, 0, 18])
    write(words, 66, h / 2 + 18, { size: 52, color: INK, weight: 700, max: w - 100 })
    ctx.restore()
  })
}

function hundred(t: number) {
  const c: Camera = { x: 960, y: 292, scale: 3.05 }
  const all = firsts.map((ok, i) => ({ ok, col: i % 10, row: Math.floor(i / 10), i })).sort((a, b) => a.col + a.row - b.col - b.row)
  for (const { ok, col, row, i } of all) {
    const k = go(t, T.grid + 0.05 + (col + row) * 0.05, 0.3)
    if (k <= 0) continue
    const turned = !ok && t >= T.red + (i % 7) * 0.06
    const lift = ok ? 0 : soft(go(t, T.red + (i % 7) * 0.06, 0.35)) * 13
    const x = col * 20.5, y = row * 20.5, z = (1 - k * k) * 34 + lift
    faded(k * 3, () => {
      if (lift) ghost(c, [x + 2, y + 2, -0.5, x + 15, y + 15, 0], '#0f1c5c', 0.5)
      block(ctx, c, [x, y, z, x + 16, y + 16, z + 14], turned ? RED : ['#d9a566', '#d29c5b', '#dfae72'][i % 3], lift > 6 ? undefined : ' ')
    })
  }
}

function ending(t: number) {
  logo(t, T.end, 470)
  write('Try the answer before you trust it.', W / 2, 660, { size: 66, align: 'center', weight: 700, alpha: soft(go(t, T.end + 0.6, 0.3)) })
  write('Free and open source. Works with any AI model.', W / 2, 748, { size: 48, align: 'center', color: PALE, alpha: soft(go(t, T.end + 1, 0.3)) })
  write('github.com/rishitha-muddana/tryfirst', W / 2, 880, { size: 48, align: 'center', color: TAPE, alpha: soft(go(t, T.end + 1.4, 0.3)) })
}

/** Each scene fades up from the blanket, so a change of subject reads as one. */
const scenes: [from: number, draw: (t: number) => void][] = [
  [0, opening], [T.what[0], places], [T.ask[0], chat], [T.s1[0], sizes], [T.s2[0], loading], [T.s3[0], rules], [T.s4[0], rough],
  [T.answer[0], card], [T.just[0], kitchen], [T.errands[0], town], [T.own[0], questions], [T.held[0], hundred], [T.end, ending],
]

function draw(t: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1
  drawBlanket(ctx, W, H, 56)
  const i = scenes.findLastIndex(([from]) => t >= from)
  const [from, paint] = scenes[i]
  const plain = [opening, places, ending, hundred, sizes, questions].includes(paint)
  ctx.save(); if (!plain) ctx.globalAlpha = 1; paint(t); ctx.restore()
  // drawPieces resets the canvas alpha, so the fade is laid over the top instead.
  const cover = plain ? 0 : 1 - soft(go(t, from, 0.22))
  if (cover > 0) faded(cover, () => drawBlanket(ctx, W, H, 56))

  say(t, T.what, 'A new ability for any AI model.', { text: 'It tries the plan before you trust the answer.', at: 2.9 })
  say(t, T.ask, 'Here’s one example: moving day.')
  say(t, T.says, 'The AI model says yes.', { text: 'It added up the space. It never tried the plan.', at: 11 })
  say(t, T.s1, '1. Try First turns words into data', { text: 'Each one gets a length, a width and a height.', at: 14.3 })
  say(t, T.s2, '2. It builds a pretend van and tries')
  tries.forEach((a, k) => say(t, [T.tries[k], T.tries[k] + 1.45], a.ask, { text: `No. It’s ${Math.round(a.over)} inches too ${a.word}.`, at: T.tries[k] + T.hit, color: TAPE }))
  say(t, T.s3, '3. It checks every rule', { text: 'A second program does this part, to catch mistakes.', at: 23.8 })
  const yes = roughly.byTrips[1] ?? 0
  say(t, T.s4, '4. It tells you how sure it is', t < T.sure ? { text: 'Only know rough sizes? It tries 60 likely ones.', at: 26.8 } : { text: `${yes} of 60 fit. So the answer is “${headline(roughly)}”`, at: T.sure, color: TAPE })
  say(t, T.answer, 'You get a tested answer, and a fix.')
  say(t, T.just, 'That was just one example.')
  say(t, T.dinner, 'Will dinner be ready by 7?', { text: `No. ${clock(dinner.plan.finish)} at the soonest. A second oven makes it ${clock(second.finish)}.`, at: T.late, color: TAPE })
  say(t, T.errands, 'Five errands, and home by 4:20?', { text: `The AI model said ${errands[0].first}. But ${orders.work} of ${orders.all} possible orders works.`, at: T.found, color: TAPE })
  say(t, T.own, 'Or bring your own question.', { text: 'If a plan has limits, it can be tried.', at: 43.8 })
  say(t, T.held, `We asked an AI model ${asked} questions.`, { text: `${held} answers held up when we tried them. ${asked - held} didn’t.`, at: 47.4 })
  chapters(t)
}

declare global { interface Window { seek: (t: number) => string; ready: Promise<unknown> } }
window.seek = (t) => { draw(t); return canvas.toDataURL('image/jpeg', 0.95).slice(23) }
window.ready = Promise.all(['800 90px "Anybody Variable"', '500 40px "Atkinson Hyperlegible Next Variable"', '20px "Permanent Marker"'].map((f) => document.fonts.load(f)))
