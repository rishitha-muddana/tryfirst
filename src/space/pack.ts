import { atLeast } from './bound.ts'
import { problems } from './check.ts'
import { random, type Random } from '../random.ts'
import { BLANKET, bowed, canCarry, EPS, SUPPORT, turned, turns, volume } from './rules.ts'
import type { Load, Piece, Placed, Plan, Turn, Vehicle } from './types.ts'

interface Spot { piece: Piece; turn: Turn; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }

/** How to choose between the places a piece could go. Lower total wins. */
interface Taste { back: number; low: number; side: number; reach: number; snug: number }

const TASTES: Taste[] = [
  { back: 1, low: 0.6, side: 0.1, reach: 0.3, snug: 0.3 },
  { back: 0.2, low: 1, side: 0.1, reach: 0.4, snug: 0.4 },
  { back: 0.1, low: 0.1, side: 0.1, reach: 1, snug: 0.5 },
  { back: 0.5, low: 0.2, side: 0.05, reach: 0.5, snug: 1 },
]

/** The usual advice, each tried as written before anything cleverer. */
const base = (p: Piece) => p.size[0] * p.size[1]
export const ADVICE: Record<string, (a: Piece, b: Piece) => number> = {
  'biggest first': (a, b) => volume(b.size) - volume(a.size),
  'longest first': (a, b) => Math.max(...b.size) - Math.max(...a.size),
  'heaviest first': (a, b) => b.pounds - a.pounds,
  'widest base first': (a, b) => base(b) - base(a),
  'tallest first': (a, b) => b.size[2] - a.size[2],
}

/** The ways a piece can be turned, with its size each way. Worked out once per piece. */
const shapes = new WeakMap<Piece, { turn: Turn; l: number; w: number; h: number }[]>()
function shapesOf(piece: Piece) {
  let found = shapes.get(piece)
  if (!found) shapes.set(piece, (found = turns(piece).map((turn) => { const [l, w, h] = turned(piece.size, turn); return { turn, l, w, h } })))
  return found
}

const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0)

/** Puts as many pieces as it can into one vehicle, in the order given. */
function fill(order: Piece[], v: Vehicle, taste: Taste): { spots: Spot[]; left: Piece[] } {
  const [L, W, H] = v.inside
  const spots: Spot[] = []
  const left: Piece[] = []
  let points: [number, number, number][] = [[0, 0, 0]]
  let pounds = 0
  // If one box found no room and nothing has gone in since, its twins won’t fit either.
  const full = new Map<string, number>()

  for (const piece of order) {
    if (pounds + piece.pounds > v.payload || full.get(piece.group) === spots.length) { left.push(piece); continue }
    let best: Spot | null = null
    let bestScore = Infinity
    for (const { turn, l, w, h } of shapesOf(piece)) {
      const area = 2 * (l * w + l * h + w * h), base = l * w
      for (const [x0, y0, floor] of points) {
        const x1 = x0 + l, y1 = y0 + w
        // If a neighbour pokes up a little higher, rest on that one instead.
        let z0 = floor
        if (floor > EPS) for (let i = 0; i < spots.length; i++) {
          const s = spots[i]
          if (s.z1 > z0 + EPS && s.z1 <= floor + BLANKET + EPS && overlap(x0, x1, s.x0, s.x1) > EPS && overlap(y0, y1, s.y0, s.y1) > EPS) z0 = s.z1
        }
        const z1 = z0 + h
        if (x1 > L + EPS || y1 > W + EPS || z1 > H + EPS) continue
        const score0 = (taste.back * x0) / L + (taste.low * z0) / H + (taste.side * y0) / W + (taste.reach * x1) / L
        if (score0 - taste.snug >= bestScore) continue
        let ok = true, held = z0 < EPS ? base : 0
        let touch = (x0 < EPS ? w * h : 0) + (y0 < EPS ? l * h : 0) + (y1 > W - EPS ? l * h : 0) + (z0 < EPS ? l * w : 0)
        for (let i = 0; i < spots.length; i++) {
          const s = spots[i]
          // Most pieces are nowhere near this one.
          if (s.x0 > x1 + EPS || s.x1 < x0 - EPS || s.y0 > y1 + EPS || s.y1 < y0 - EPS || s.z0 > z1 + BLANKET + EPS || s.z1 < z0 - BLANKET - EPS) continue
          const x = overlap(x0, x1, s.x0, s.x1), y = overlap(y0, y1, s.y0, s.y1), z = overlap(z0, z1, s.z0, s.z1)
          if (x > EPS && y > EPS) {
            if (z > EPS) { ok = false; break }
            if (s.z1 <= z0 + EPS) {
              if (!canCarry(s.piece, s.turn, piece)) { ok = false; break }
              held += x * y
            } else if (!canCarry(piece, turn, s.piece)) { ok = false; break }
            touch += x * y
          } else if (z > EPS) {
            if (y > EPS) touch += y * z
            else if (x > EPS) touch += x * z
          }
        }
        if (!ok || held < SUPPORT * base - EPS) continue
        const score = score0 - (taste.snug * touch) / area
        if (score < bestScore) { bestScore = score; best = { piece, turn, x0, y0, z0, x1, y1, z1 } }
      }
    }
    if (!best) { left.push(piece); full.set(piece.group, spots.length); continue }
    const b = best
    spots.push(b)
    pounds += piece.pounds
    // New places to try: past its end, beside it and on top, each slid back until it touches something.
    for (const [x, y, z] of [[b.x1, b.y0, b.z0], [b.x0, b.y1, b.z0], [b.x0, b.y0, b.z1]]) {
      let sx = 0, sy = 0, sz = 0
      for (const s of spots) {
        const inX = s.x0 <= x + EPS && s.x1 > x + EPS, inY = s.y0 <= y + EPS && s.y1 > y + EPS, inZ = s.z0 <= z + EPS && s.z1 > z + EPS
        if (inY && inZ && s.x1 <= x + EPS && s.x1 > sx) sx = s.x1
        if (inX && inZ && s.y1 <= y + EPS && s.y1 > sy) sy = s.y1
        if (inX && inY && s.z1 <= z + EPS && s.z1 > sz) sz = s.z1
      }
      // A corner hanging in the air is only useful once it has dropped onto something.
      if (sz === z) points.push([x, y, z], [sx, y, z], [x, sy, z])
      else points.push([x, y, sz])
    }
    const seen = new Set<number>()
    points = points.filter(([x, y, z]) => {
      if (x > L - 1 || y > W - 1 || z > H - 1) return false
      if (x >= b.x0 - EPS && x < b.x1 - EPS && y >= b.y0 - EPS && y < b.y1 - EPS && z >= b.z0 - EPS && z < b.z1 - EPS) return false
      const key = Math.round(x * 8) * 4e6 + Math.round(y * 8) * 2e3 + Math.round(z * 8)
      return !seen.has(key) && seen.add(key)
    })
  }
  return { spots, left }
}

/**
 * The order to carry things in: whatever is behind or underneath goes first.
 * Null when some piece could never be reached, which rules the load out.
 */
export function loadingOrder(load: Placed[]): Load | null {
  const box = load.map((p) => { const s = turned(p.piece.size, p.turn); return { p, lo: p.at, hi: [p.at[0] + s[0], p.at[1] + s[1], p.at[2] + s[2]] } })
  const before = box.map((b) => box.filter((a) => {
    if (a === b) return false
    const x = overlap(a.lo[0], a.hi[0], b.lo[0], b.hi[0]), y = overlap(a.lo[1], a.hi[1], b.lo[1], b.hi[1]), z = overlap(a.lo[2], a.hi[2], b.lo[2], b.hi[2])
    return y > EPS && ((z > EPS && a.hi[0] <= b.lo[0] + EPS) || (x > EPS && b.lo[2] - a.hi[2] > -EPS && b.lo[2] - a.hi[2] <= BLANKET + EPS))
  }))
  const done = new Set<(typeof box)[0]>()
  const out: Load = []
  while (out.length < box.length) {
    const ready = box.filter((b, i) => !done.has(b) && before[i].every((a) => done.has(a)))
    if (!ready.length) return null
    const next = ready.reduce((m, b) => (b.lo[0] + b.lo[2] * 0.6 + b.lo[1] * 0.05 < m.lo[0] + m.lo[2] * 0.6 + m.lo[1] * 0.05 ? b : m))
    done.add(next)
    out.push(next.p)
  }
  return out
}

export interface Effort {
  /** How many complete loadings to build at most. */
  tries?: number
  seed?: number
  /** Stop once a plan this short is found. */
  goal?: number
}

/** One complete way of moving everything: fill a van, then another, until nothing is left. */
function build(order: Piece[], v: Vehicle, taste: Taste, limit: number): Spot[][] | null {
  const trips: Spot[][] = []
  let rest = order
  while (rest.length) {
    if (trips.length === limit) return null
    const { spots, left } = fill(rest, v, taste)
    if (!spots.length) return null
    trips.push(spots)
    rest = left
  }
  return trips
}

/** What is left for the last trip, as a share of a van. Emptier means closer to saving a trip. */
const lastTrip = (trips: Spot[][]) => trips[trips.length - 1].reduce((n, s) => n + volume(s.piece.size), 0)
/** With no second trip, everything after the first load is left behind. */
const leftOut = (trips: Spot[][]) => trips.slice(1).reduce((n, t) => n + lastTrip([t]), 0)

const jitter = (r: Random, x: number) => Math.max(0, x + (r() - 0.5) * 0.8)

/** Finds the fewest trips it can, and says whether fewer is possible at all. */
export function pack(all: Piece[], v: Vehicle, effort: Effort = {}): Plan {
  const least = atLeast(all, v)
  const plan = search(all.map((p) => bowed(p, v)), v, least, effort)
  if (plan.trips.length <= least || !all.some((p) => bowed(p, v) !== p)) return plan
  // Bent mattresses stand up, but a stack of flat ones is lower.
  const flat = search(all, v, least, effort), better = flat.trips.length && (!plan.trips.length || flat.trips.length < plan.trips.length)
  return { ...(better ? flat : plan), tried: plan.tried + flat.tried }
}

function search(pieces: Piece[], v: Vehicle, least: number, { tries = 400, seed = 1, goal }: Effort): Plan {
  if (!pieces.length) return { trips: [], atLeast: 0, proven: true, tried: 0 }
  if (least === Infinity) return { trips: [], atLeast: Infinity, proven: true, tried: 0 }
  const stop = v.once ? 1 : Math.max(least, goal ?? 0)
  const r = random(seed)
  let best: { trips: Load[]; rest: number; order: Piece[]; taste: Taste } | null = null
  let tried = 0

  const attempt = (order: Piece[], taste: Taste) => {
    tried++
    const trips = build(order, v, taste, best && !v.once ? best.trips.length : 60)
    if (!trips) return
    const rest = v.once ? leftOut(trips) : lastTrip(trips)
    if (best && ((trips.length > best.trips.length && !v.once) || ((trips.length === best.trips.length || v.once) && rest >= best.rest))) return
    const loads: Load[] = []
    for (const spots of trips) {
      const load = loadingOrder(spots.map((s) => ({ piece: s.piece, at: [s.x0, s.y0, s.z0], turn: s.turn })))
      if (!load || problems(load, v).length) return
      loads.push(load)
    }
    best = { trips: loads, rest, order, taste }
  }
  const found = () => best !== null && (best as { trips: Load[] }).trips.length <= stop

  search: for (const taste of TASTES) for (const by of Object.values(ADVICE)) {
    if (tried >= tries || found()) break search
    attempt([...pieces].sort(by), taste)
  }
  while (tried < tries && !found()) {
    const from = best as { order: Piece[]; taste: Taste } | null
    const taste = from && r() < 0.6 ? from.taste : TASTES[Math.floor(r() * TASTES.length)]
    const next: Taste = { back: jitter(r, taste.back), low: jitter(r, taste.low), side: jitter(r, taste.side) / 2, reach: jitter(r, taste.reach), snug: jitter(r, taste.snug) }
    const order = from ? [...from.order] : [...pieces]
    const swaps = 1 + Math.floor(r() * r() * order.length * 0.5)
    for (let k = 0; k < swaps; k++) {
      const [moved] = order.splice(Math.floor(r() * order.length), 1)
      order.splice(Math.floor(r() * r() * (order.length + 1)), 0, moved)
    }
    attempt(order, next)
  }
  if (!best) return { trips: [], atLeast: least, proven: false, tried }
  const { trips } = best as { trips: Load[] }
  return { trips, atLeast: least, proven: trips.length === least, tried }
}

/** Loads by one piece of advice and nothing else, for comparing advice. */
export function packBy(advice: keyof typeof ADVICE, pieces: Piece[], v: Vehicle) {
  return build(pieces.map((p) => bowed(p, v)).sort(ADVICE[advice]), v, TASTES[0], 60)?.length ?? Infinity
}
