import { forms, turned, turns } from './rules.ts'
import type { Piece, Vehicle } from './types.ts'

/**
 * The fewest trips anyone could need, however cleverly they load.
 *
 * Plain volume says two 60%-wide sofas take 1.2 vans. They really take two, because
 * they can’t sit side by side. The functions below (“dual feasible functions”,
 * Fekete and Schepers, 2004) round sizes up without ever overcounting: pieces that
 * fit together in one van always still add up to at most 1.
 */
const steps = (k: number) => (x: number) => {
  const n = (k + 1) * x
  return Math.abs(n - Math.round(n)) < 1e-9 ? x : Math.floor(n) / k
}
const ends = (e: number) => (x: number) => (x > 1 - e + 1e-9 ? 1 : x < e - 1e-9 ? 0 : x)
const roundings = [(x: number) => x, steps(1), steps(2), steps(3), steps(4), ends(0.25), ends(1 / 3), ends(0.5)]

export function atLeast(pieces: Piece[], vehicle: Vehicle): number {
  if (!pieces.length) return 0
  const [L, W, H] = vehicle.inside
  // Pieces of one group share a size, so count them together.
  const kinds = new Map<string, { n: number; shapes: [number, number, number][] }>()
  for (const p of pieces) {
    const key = `${p.size}|${p.tips}`
    const seen = kinds.get(key)
    if (seen) { seen.n++; continue }
    const shapes = forms(p, vehicle).flatMap((f) => turns(f).map((t) => turned(f.size, t))).map((s): [number, number, number] => [s[0] / L, s[1] / W, s[2] / H]).filter((s) => s.every((x) => x <= 1 + 1e-9))
    if (!shapes.length) return Infinity
    kinds.set(key, { n: 1, shapes })
  }
  let most = pieces.reduce((n, p) => n + p.pounds, 0) / vehicle.payload
  for (const f of roundings) for (const g of roundings) for (const h of roundings) {
    let sum = 0
    for (const { n, shapes } of kinds.values()) sum += n * Math.min(...shapes.map((s) => f(s[0]) * g(s[1]) * h(s[2])))
    if (sum > most) most = sum
  }
  return Math.max(1, Math.ceil(most - 1e-6))
}

/** Two pieces that can never share this vehicle, however they are turned. The simplest proof there is. */
export function clash(pieces: Piece[], v: Vehicle): [Piece, Piece] | undefined {
  const kinds = [...new Map(pieces.map((p) => [p.group, p])).values()].map((p) => ({ p, ways: forms(p, v).flatMap((f) => turns(f).map((t) => turned(f.size, t))).filter((s) => s.every((n, k) => n <= v.inside[k])) }))
  for (const [i, a] of kinds.entries()) for (const b of kinds.slice(i + 1))
    if (a.ways.every((s) => b.ways.every((t) => [0, 1, 2].every((k) => s[k] + t[k] > v.inside[k] + 1e-6)))) return [a.p, b.p]
}
