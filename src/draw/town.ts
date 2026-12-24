import type { Day, Plan } from '../time/types.ts'
import { clock } from '../time/judge.ts'
import { block, face, paintOrder, project, scrawl, shade, type Box, type Camera } from './iso.ts'
import { belongs, colors, tag } from './lanes.ts'

type Ctx = CanvasRenderingContext2D
interface Part { box: Box; color: string; after?: () => void }

const STEP = 74, ROAD = 24, LOT = STEP - ROAD
/** Home is in the middle, and stops fill the lots around it. */
const LOTS: [number, number][] = [[1, 1], [0, 0], [2, 0], [2, 2], [0, 2], [1, 2], [2, 1], [1, 0], [0, 1]]
const EDGE = STEP * 3 + ROAD

export function townCamera(x: number, y: number, w: number, h: number): Camera {
  const C = Math.cos(Math.PI / 6), top = -34, bottom = EDGE + 8
  const scale = Math.min(w / (2 * EDGE * C), h / (bottom - top))
  return { scale, x: x + w / 2, y: y + h / 2 - ((top + bottom) / 2) * scale }
}

interface Spot { name: string; x: number; y: number; height: number }
/** Where everything stands. Distances here are only a picture; the plan uses the real driving times. */
function spots(day: Day): Map<string, Spot> {
  const names = [day.from ?? 'home', ...day.steps.map((s) => s.place!)].filter((n, i, all) => n && all.indexOf(n) === i)
  return new Map(names.slice(0, LOTS.length).map((name, i) => [name, { name, x: ROAD + LOTS[i][0] * STEP, y: ROAD + LOTS[i][1] * STEP, height: 20 + ((i * 7) % 4) * 4 }]))
}

/** The way from one front door to another, along the roads. */
function way(a: Spot, b: Spot): [number, number][] {
  const ax = a.x + LOT / 2, ay = a.y + LOT + ROAD / 2, bx = b.x + LOT / 2, by = b.y + LOT + ROAD / 2
  if (ay === by) return [[ax, ay], [bx, by]]
  // Turn at the cross street nearest to both.
  const side = bx > ax ? b.x - ROAD / 2 : bx < ax ? a.x - ROAD / 2 : a.x - ROAD / 2
  return [[ax, ay], [side, ay], [side, by], [bx, by]]
}
function along(path: [number, number][], k: number) {
  const legs = path.slice(1).map((p, i) => ({ from: path[i], to: p, n: Math.abs(p[0] - path[i][0]) + Math.abs(p[1] - path[i][1]) }))
  let left = legs.reduce((n, l) => n + l.n, 0) * Math.min(1, Math.max(0, k))
  const seen: [number, number][] = [path[0]]
  for (const l of legs) {
    const f = l.n ? Math.min(1, left / l.n) : 1
    const at: [number, number] = [l.from[0] + (l.to[0] - l.from[0]) * f, l.from[1] + (l.to[1] - l.from[1]) * f]
    seen.push(at)
    if (left <= l.n) return { at, seen, sideways: l.from[1] === l.to[1] }
    left -= l.n
  }
  return { at: path[path.length - 1], seen, sideways: true }
}

/** The drives in a plan: from where, to where, and when. */
export function drives(plan: Plan, day: Day) {
  const out: { from: string; to: string; leave: number; arrive: number; begin: number }[] = []
  let where = day.from, free = day.start
  for (const s of plan.slots.filter((s) => s.step.place)) {
    const to = s.step.place!
    if (where !== undefined && where !== to) out.push({ from: where, to, leave: free, arrive: free + day.travel(where, to), begin: s.start })
    where = to; free = s.end
  }
  if (where !== undefined && day.to !== undefined && where !== day.to) out.push({ from: where, to: day.to, leave: free, arrive: free + day.travel(where, day.to), begin: Infinity })
  return out
}

/** The pretend town at one moment, with the van on its way. */
export function drawTown(ctx: Ctx, c: Camera, plan: Plan, day: Day, now: number, { size = 13, tags = true } = {}) {
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  const places = spots(day), tint = colors(day), legs = drives(plan, day)
  const partOf = new Map(day.steps.map((s) => [s.place!, belongs(s, day)]))
  const slotAt = new Map(plan.slots.map((s) => [s.step.place!, s]))
  face(ctx, [q(6, 8, -8), q(EDGE + 10, 8, -8), q(EDGE + 10, EDGE + 12, -8), q(6, EDGE + 12, -8)], 'rgba(9,18,58,.32)')
  block(ctx, c, [0, 0, -7, EDGE, EDGE, 0], '#8d99b8')
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = ROAD + i * STEP, y = ROAD + j * STEP
    face(ctx, [q(x - 3, y - 3, 0), q(x + LOT + 3, y - 3, 0), q(x + LOT + 3, y + LOT + 3, 0), q(x - 3, y + LOT + 3, 0)], '#dfe5f0')
    face(ctx, [q(x, y, 0), q(x + LOT, y, 0), q(x + LOT, y + LOT, 0), q(x, y + LOT, 0)], '#9ccf9f')
  }
  // Dashes down the middle of each road.
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1, c.scale * 1.1); ctx.setLineDash([c.scale * 6, c.scale * 5]); ctx.beginPath()
  for (let i = 0; i < 4; i++) { const m = i * STEP + ROAD / 2; ctx.moveTo(...q(m, 4, 0)); ctx.lineTo(...q(m, EDGE - 4, 0)); ctx.moveTo(...q(4, m, 0)); ctx.lineTo(...q(EDGE - 4, m, 0)) }
  ctx.stroke(); ctx.restore()

  // The route so far, and where that leaves the van.
  let at = places.get(day.from ?? 'home') ?? [...places.values()][0], sideways = true
  let van: [number, number] = [at.x + LOT / 2, at.y + LOT + ROAD / 2]
  ctx.save(); ctx.strokeStyle = '#ffd02e'; ctx.lineWidth = c.scale * 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  for (const leg of legs) {
    const a = places.get(leg.from), b = places.get(leg.to)
    if (!a || !b || now < leg.leave) break
    const go = along(way(a, b), (now - leg.leave) / Math.max(1, leg.arrive - leg.leave))
    ctx.beginPath(); go.seen.forEach(([x, y], i) => (i ? ctx.lineTo(...q(x, y, 0)) : ctx.moveTo(...q(x, y, 0)))); ctx.stroke()
    van = go.at; sideways = go.sideways; at = b
  }
  ctx.restore()

  const parts: Part[] = [], signs: (() => void)[] = []
  const add = (box: Box, color: string, after?: () => void) => parts.push({ box, color, after })
  const tree = (x: number, y: number) => { add([x + 1.6, y + 1.6, 0, x + 3.4, y + 3.4, 4], '#8f5330'); add([x, y, 4, x + 5, y + 5, 13], '#3fae78') }
  for (const [i, j] of LOTS) if (![...places.values()].some((p) => p.x === ROAD + i * STEP && p.y === ROAD + j * STEP)) for (const [a, b] of [[8, 9], [30, 14], [17, 32], [38, 36], [6, 38]]) tree(ROAD + i * STEP + a, ROAD + j * STEP + b)
  for (const p of places.values()) {
    const home = p.name === (day.from ?? 'home') || p.name === day.to, x0 = p.x + 6, y0 = p.y + 6, x1 = p.x + LOT - 6, y1 = p.y + LOT - 9, z = home ? 17 : p.height
    const color = home ? '#fbf3df' : tint.get(partOf.get(p.name)!) ?? '#cfd6ea', slot = slotAt.get(p.name)
    tree(p.x + LOT - 5, p.y + 1)
    add([x0, y0, 0, x1, y1, z], color, () => {
      const pane = (a: number, b: number, lo: number, hi: number, fill: string) => face(ctx, [q(a, y1, lo), q(b, y1, lo), q(b, y1, hi), q(a, y1, hi)], fill)
      const mid = (x0 + x1) / 2
      pane(mid - 4, mid + 4, 0, 11, '#33416b')
      for (const w of [x0 + 3, x1 - 10]) pane(w, w + 7, 4, 11, '#d8f0fa')
      if (home) {
        const top = z + 15, my = (y0 + y1) / 2
        face(ctx, [q(x0 - 2, y0 - 2, z), q(x1 + 2, y0 - 2, z), q(x1 + 2, my, top), q(x0 - 2, my, top)], shade('#e2553f', -0.25))
        face(ctx, [q(x0 - 2, y1 + 2, z), q(x1 + 2, y1 + 2, z), q(x1 + 2, my, top), q(x0 - 2, my, top)], '#e2553f', shade('#e2553f', -0.42), Math.max(0.6, c.scale * 0.42))
        face(ctx, [q(x1, y0, z), q(x1, y1, z), q(x1, my, top - 1)], shade('#fbf3df', -0.2))
      } else {
        pane(x0 + 1, x1 - 1, z - 10, z - 2, '#ffffff')
        scrawl(ctx, c, p.name, [x0, x1], y1, z - 6, Math.min(7, (x1 - x0 - 4) / (p.name.length * 0.62)), '#161f42')
      }
    })
    if (home) continue
    const [sx, sy] = q((x0 + x1) / 2, (y0 + y1) / 2, z + 5)
    if (slot && tags) signs.push(() => {
      if (now >= slot.end) tag(ctx, `Done ${clock(slot.end).replace(/ [ap]m/, '')}`, sx, sy, size, '#ffd02e', '#161f42')
      else if (now >= slot.start) tag(ctx, p.name[0].toUpperCase() + p.name.slice(1), sx, sy, size * 1.1, '#161f42')
      else if (slot.step.closes) tag(ctx, `Closes ${clock(slot.step.closes).replace(/ [ap]m/, '')}`, sx, sy, size, '#fff', '#161f42')
      else if (slot.step.fixed) tag(ctx, `At ${clock(slot.step.fixed).replace(/ [ap]m/, '')}`, sx, sy, size, '#fff', '#161f42')
    })
  }
  const [vx, vy] = van, l = 9.5, w = 5
  const body: Box = sideways ? [vx - l, vy - w, 2, vx + l * 0.45, vy + w, 12] : [vx - w, vy - l * 0.45, 2, vx + w, vy + l, 12]
  const cab: Box = sideways ? [vx + l * 0.45, vy - w, 2, vx + l, vy + w, 8.5] : [vx - w, vy - l, 2, vx + w, vy - l * 0.45, 8.5]
  add(body, '#ffd02e'); add(cab, '#ffd02e')
  for (const i of paintOrder(parts.map((p) => p.box))) { block(ctx, c, parts[i].box, parts[i].color); parts[i].after?.() }
  signs.forEach((s) => s())
}
