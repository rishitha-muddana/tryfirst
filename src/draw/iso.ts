import { corners } from '../space/rules.ts'
import type { Piece, Placed, Vehicle } from '../space/types.ts'
import { parts } from './art.ts'

/**
 * Draws boxes seen from the back right corner of the van, on a plain canvas.
 * x (towards the door) goes down and to the right, y down and to the left, z up.
 */
const C = Math.cos(Math.PI / 6), S = 0.5
type Ctx = CanvasRenderingContext2D
export interface Camera { x: number; y: number; scale: number }
export type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]

export const project = (c: Camera, x: number, y: number, z: number): [number, number] => [c.x + (x - y) * C * c.scale, c.y + ((x + y) * S - z) * c.scale]

const hex = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const shades = new Map<string, string>()
/** Mixes towards the blue of the blanket for shadow and towards white for light. */
export function shade(color: string, k: number): string {
  const key = color + k
  let s = shades.get(key)
  if (!s) {
    const to = k < 0 ? [24, 32, 78] : [255, 255, 255]
    s = `rgb(${hex(color).map((v, i) => Math.round(v + (to[i] - v) * Math.abs(k))).join()})`
    shades.set(key, s)
  }
  return s
}

export function face(ctx: Ctx, points: [number, number][], fill: string | null, line?: string, width = 1) {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke() }
}

export function block(ctx: Ctx, c: Camera, [x0, y0, z0, x1, y1, z1]: Box, color: string, label?: string) {
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  const line = shade(color, -0.42), w = Math.max(0.6, c.scale * 0.42)
  face(ctx, [q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], shade(color, 0.16), line, w)
  face(ctx, [q(x0, y1, z0), q(x1, y1, z0), q(x1, y1, z1), q(x0, y1, z1)], color, line, w)
  face(ctx, [q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)], shade(color, -0.2), line, w)
  if (!label) return
  // Tape along the top, and a marker scrawl on the side you can see.
  const m = (y0 + y1) / 2, t = Math.min(1.6, (y1 - y0) * 0.09)
  face(ctx, [q(x0, m - t, z1), q(x1, m - t, z1), q(x1, m + t, z1), q(x0, m + t, z1)], shade(color, 0.45))
  scrawl(ctx, c, label, [x0, x1], y1, (z0 + z1) / 2, Math.min((x1 - x0) / (label.length * 0.62), (z1 - z0) * 0.42), 'rgba(38,30,60,.82)')
}

/** Marker writing on a side that faces you. */
export function scrawl(ctx: Ctx, c: Camera, words: string, [x0, x1]: readonly [number, number], y: number, z: number, size: number, color: string) {
  const [lx, ly] = project(c, (x0 + x1) / 2, y, z)
  ctx.save()
  ctx.transform(C * c.scale, S * c.scale, 0, c.scale, lx, ly)
  ctx.font = `${size}px "Permanent Marker"`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color
  ctx.fillText(words, 0, 0)
  ctx.restore()
}

/** True when `a` has to be painted before `b`. */
function behind(a: Box, b: Box): boolean {
  // Nothing to decide unless they overlap on screen.
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    // Along this diagonal of the screen, are the two outlines clear of each other?
    if (a[i + 3] - a[j] <= b[i] - b[j + 3] + 1e-6 || b[i + 3] - b[j] <= a[i] - a[j + 3] + 1e-6) return false
  }
  return a[3] <= b[0] + 1e-6 || a[4] <= b[1] + 1e-6 || a[5] <= b[2] + 1e-6
}

/** Back to front. */
export function paintOrder(boxes: Box[]): number[] {
  const waits = boxes.map(() => 0)
  const frees: number[][] = boxes.map(() => [])
  for (let i = 0; i < boxes.length; i++) for (let j = 0; j < boxes.length; j++) if (i !== j && behind(boxes[i], boxes[j])) { frees[i].push(j); waits[j]++ }
  const depth = (b: Box) => b[0] + b[1] + b[2]
  const left = new Set(boxes.keys())
  const out: number[] = []
  while (left.size) {
    let next = -1
    for (const i of left) if (waits[i] === 0 && (next < 0 || depth(boxes[i]) < depth(boxes[next]))) next = i
    if (next < 0) next = [...left].reduce((a, b) => (depth(boxes[a]) < depth(boxes[b]) ? a : b))
    left.delete(next)
    out.push(next)
    for (const j of frees[next]) waits[j]--
  }
  return out
}

const made = new WeakMap<Piece, Map<string, { box: Box; color: string; label?: string }[]>>()
/** The parts of a piece turned the way it is loaded, already in painting order. */
function turnedParts({ piece, turn }: Placed, i: number) {
  let byTurn = made.get(piece)
  if (!byTurn) made.set(piece, (byTurn = new Map()))
  const key = turn.join()
  let list = byTurn.get(key)
  if (!list) {
    const all = parts(piece, i).map(({ at, color, label }) => {
      const lo = turn.map((a) => at[a] * piece.size[a]), hi = turn.map((a) => at[a + 3] * piece.size[a])
      return { box: [...lo, ...hi] as unknown as Box, color, label }
    })
    list = paintOrder(all.map((a) => a.box)).map((k) => all[k])
    byTurn.set(key, list)
  }
  return list
}

export interface Actor extends Placed { index: number; alpha?: number; tint?: string }

export function drawPieces(ctx: Ctx, c: Camera, actors: Actor[]) {
  const boxes = actors.map((a) => { const { lo, hi } = corners(a); return [...lo, ...hi] as unknown as Box })
  for (const i of paintOrder(boxes)) {
    const a = actors[i]
    ctx.globalAlpha = a.alpha ?? 1
    for (const { box: b, color, label } of turnedParts(a, a.index)) block(ctx, c, [b[0] + a.at[0], b[1] + a.at[1], b[2] + a.at[2], b[3] + a.at[0], b[4] + a.at[1], b[5] + a.at[2]], a.tint ?? color, label)
  }
  ctx.globalAlpha = 1
}

const CAB = 52
function wheel(ctx: Ctx, c: Camera, x: number, y: number, r: number) {
  const ring = (rad: number, at: number): [number, number][] => Array.from({ length: 36 }, (_, i) => project(c, x + Math.cos((i / 18) * Math.PI) * rad, at, -r * 0.62 + Math.sin((i / 18) * Math.PI) * rad))
  face(ctx, ring(r, y - 8), '#131a33'); face(ctx, ring(r, y), '#1f2846'); face(ctx, ring(r * 0.52, y), '#c9d3e0'); face(ctx, ring(r * 0.18, y), '#5a6685')
}

/** The van without its near walls, so you can see in. Call `drawVanFront` after the pieces. */
export function drawVan(ctx: Ctx, c: Camera, v: Vehicle, paint = '#f4f7fb') {
  const [L, W, H] = v.inside
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  const line = 'rgba(20,28,64,.55)', w = Math.max(0.8, c.scale * 0.5)
  const cabTop = Math.min(H, 58), t = 3
  if (v.once) {
    // Something you fill once, such as a trunk or a closet, is just an open box.
    face(ctx, [q(-t, 0, -4), q(L + 5, 0, -4), q(L + 5, W + 7, -4), q(-t, W + 7, -4)], 'rgba(9,18,58,.32)')
  } else {
    // Shadow on the ground.
    face(ctx, [q(-CAB - 6, 10, -22), q(L + 10, 10, -22), q(L + 10, W + 16, -22), q(-CAB - 6, W + 16, -22)], 'rgba(9,18,58,.32)')
    for (const x of [-30, L - 24]) wheel(ctx, c, x, 10, 13)
    // Cab, with a window in the door.
    block(ctx, c, [-CAB, 2, -9, -t, W - 2, cabTop * 0.52], paint)
    block(ctx, c, [-CAB + 14, 4, cabTop * 0.52, -t, W - 4, cabTop], paint)
    face(ctx, [q(-CAB + 19, W - 4, cabTop * 0.56), q(-9, W - 4, cabTop * 0.56), q(-9, W - 4, cabTop * 0.93), q(-CAB + 22, W - 4, cabTop * 0.93)], '#8fc3de', line, w)
    face(ctx, [q(-CAB + 4, W - 2, cabTop * 0.2), q(-CAB + 12, W - 2, cabTop * 0.2), q(-CAB + 12, W - 2, cabTop * 0.34), q(-CAB + 4, W - 2, cabTop * 0.34)], '#ffd02e', line, w)
  }
  // Floor and the two far walls.
  block(ctx, c, [-t, -t, v.once ? -2 : -9, L, W, 0], '#c7d0dd')
  face(ctx, [q(0, 0, 0), q(L, 0, 0), q(L, 0, H), q(0, 0, H)], '#dbe3ed', line, w)
  face(ctx, [q(0, 0, 0), q(0, W, 0), q(0, W, H), q(0, 0, H)], '#c9d4e2', line, w)
  ctx.strokeStyle = 'rgba(70,90,140,.22)'; ctx.lineWidth = w
  ctx.beginPath()
  for (let x = 16; x < L; x += 16) { ctx.moveTo(...q(x, 0, 0)); ctx.lineTo(...q(x, 0, H)); ctx.moveTo(...q(x, 0, 0)); ctx.lineTo(...q(x, W, 0)) }
  for (let y = 16; y < W; y += 16) { ctx.moveTo(...q(0, y, 0)); ctx.lineTo(...q(0, y, H)) }
  ctx.stroke()
  // Top edges have thickness.
  face(ctx, [q(-t, -t, H), q(L, -t, H), q(L, 0, H), q(0, 0, H), q(0, W, H), q(-t, W, H)], paint, line, w)
}

export function drawVanFront(ctx: Ctx, c: Camera, v: Vehicle) {
  const [L, W, H] = v.inside
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  const w = Math.max(1, c.scale * 0.9)
  ctx.lineCap = 'round'
  face(ctx, [q(0, W, 0), q(L, W, 0), q(L, W, H), q(0, W, H)], 'rgba(255,255,255,.05)', 'rgba(255,255,255,.75)', w)
  face(ctx, [q(L, 0, 0), q(L, W, 0), q(L, W, H), q(L, 0, H)], null, 'rgba(255,255,255,.75)', w)
  if (v.once) return
  for (const x of [-30, L - 24]) wheel(ctx, c, x, W + 1, 13)
  face(ctx, [q(L, 5, -7), q(L, 14, -7), q(L, 14, -2), q(L, 5, -2)], '#e2412c')
  face(ctx, [q(L, W - 14, -7), q(L, W - 5, -7), q(L, W - 5, -2), q(L, W - 14, -2)], '#e2412c')
}

/** Places a vehicle in the middle of an area, with room behind it for things waiting outside. */
export function frame(v: Vehicle, width: number, height: number, { behind = 0, pad = 0.06 } = {}): Camera {
  const [L, W, H] = v.inside
  const cab = v.once ? 6 : CAB
  const left = -(W + cab) * C, right = (L + behind) * C, top = -Math.max(H, v.once ? 0 : Math.min(H, 58) + (CAB - 18) * S), bottom = (L + W + behind) * S + (v.once ? 6 : 22)
  const scale = Math.min((width * (1 - 2 * pad)) / (right - left), (height * (1 - 2 * pad)) / (bottom - top))
  return { scale, x: width / 2 - ((left + right) / 2) * scale, y: height / 2 - ((top + bottom) / 2) * scale }
}

/** The quilted moving blanket everything stands on. */
export function drawBlanket(ctx: Ctx, width: number, height: number, unit = 34, shift = 0) {
  ctx.fillStyle = '#27439b'
  ctx.fillRect(0, 0, width, height)
  const rows = Math.ceil(height / unit) + 2
  for (const [color, dy] of [['rgba(10,22,80,.38)', 1.6], ['rgba(150,175,255,.30)', 0]] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, unit * 0.045); ctx.lineJoin = 'round'
    ctx.setLineDash([unit * 0.17, unit * 0.09])
    ctx.beginPath()
    for (let r = -1; r < rows; r++) for (let x = -1; x * unit < width + unit; x++) {
      const y = r * unit + ((shift % unit) + unit) % unit + dy
      if (x < 0) ctx.moveTo(x * unit, y + (x & 1 ? unit / 2 : 0))
      else ctx.lineTo(x * unit, y + (x & 1 ? unit / 2 : 0))
    }
    ctx.stroke()
  }
  ctx.setLineDash([])
}
