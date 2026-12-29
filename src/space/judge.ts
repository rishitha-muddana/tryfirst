import type { Line } from './read.ts'
import { clash } from './bound.ts'
import { handling, kind } from './catalog.ts'
import { pack } from './pack.ts'
import { random } from '../random.ts'
import { bowed, turned, turns } from './rules.ts'
import type { Piece, Plan, Size, Vehicle } from './types.ts'
import { vehicles } from './vehicles.ts'

/** Where between small (0), usual (1) and large (2) a line sits. */
const between = (sizes: Line['sizes'], t: number): Size => {
  const [a, b] = t <= 1 ? [sizes[0], sizes[1]] : [sizes[1], sizes[2]]
  const f = t <= 1 ? t : t - 1
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f) as unknown as Size
}

const middle = (l: Line) => Math.round((l.count[0] + l.count[1]) / 2)
const settled = (l: Line) => l.measured || l.picked !== undefined || String(l.sizes[0]) === String(l.sizes[2])

/** The actual pieces, for one set of sizes and counts. */
export function pieces(lines: Line[], size: (l: Line) => number = (l) => l.picked ?? 1, many: (l: Line) => number = middle): Piece[] {
  return lines.flatMap((l) => {
    const k = kind(l.kind)
    const n = many(l)
    return Array.from({ length: n }, (_, i): Piece => ({
      ...handling(k), ...l.rules, id: `${l.id}-${i + 1}`, group: l.id, name: n > 1 ? `${l.name} ${i + 1}` : l.name,
      size: between(l.sizes, size(l)),
    }))
  })
}

export interface Question {
  line: string
  ask: string
  /** From fewest or smallest to most or largest. */
  answers: readonly [string, string, string]
  /** Set when the question is how many, not how big. */
  counts?: readonly [number, number, number]
}

export interface Verdict {
  vehicle: Vehicle
  /** The load at the sizes assumed, checked by `problems`. */
  plan: Plan
  /** Pieces too big to get in at all, with the reason. */
  tooBig: { name: string; why: string }[]
  /** How many versions of the sizes were tried, and how many trips each took. */
  versions: number
  byTrips: Record<number, number>
  /** Share of versions where it all goes in one trip. */
  oneTrip: number
  /** Share of versions that need no more trips than `plan`. */
  holds: number
  /** The one thing worth asking, if anything would change the answer. */
  question?: Question
  /** Complete loadings built across every version. */
  tried: number
  /** Two pieces that can never travel together in this vehicle. */
  clash?: [string, string]
  /** The smallest vehicle that takes it all at once, if this one doesn’t. */
  better?: Vehicle
}

export const VERSIONS = 60

const fits = (p: Piece, v: Vehicle) => p.pounds <= v.payload && turns(p).some((t) => turned(bowed(p, v).size, t).every((s, k) => s <= v.inside[k]))

function why(p: Piece, v: Vehicle): string {
  const inside = v.name.toLowerCase()
  if (p.pounds > v.payload) return `It weighs ${p.pounds} lb, and the ${inside} can only carry ${v.payload} lb.`
  if (!p.tips && p.size[2] > v.inside[2]) return `It has to stay upright and it’s ${Math.round(p.size[2])} in tall. The ${inside} is ${v.inside[2]} in high inside.`
  return `At ${p.size.map(Math.round).join(' × ')} in, it’s bigger than the inside of the ${inside}.`
}

export interface Options {
  seed?: number
  tries?: number
  /** Called once the load itself is ready, before the sizes are varied. */
  onPlan?: (plan: Plan) => void
  /** Called after each version of the sizes. */
  onVersion?: (done: number, tried: number) => void
}

/**
 * Answers “how many trips?” and works out how much to trust the answer.
 *
 * Rough words mean unsure sizes, so the same load is packed again and again with
 * different likely sizes. If the answer never changes, the sizes don’t matter.
 * If it does, the one that matters most becomes the question.
 */
export function judge(lines: Line[], vehicle: Vehicle, { seed = 1, tries = 400, onPlan, onVersion }: Options = {}): Verdict {
  const usual = pieces(lines)
  const tooBig = lines.flatMap((l) => {
    const p = usual.find((p) => p.group === l.id)
    return p && !fits(p, vehicle) ? [{ name: l.name, why: why(p, vehicle) }] : []
  })
  const nextUp = () => vehicle.once ? undefined : vehicles.filter((v) => v.inside[0] * v.inside[1] * v.inside[2] > vehicle.inside[0] * vehicle.inside[1] * vehicle.inside[2])
    .find((v) => pack(usual, v, { tries: 80, seed }).trips.length === 1)
  if (tooBig.length) return { vehicle, plan: { trips: [], atLeast: Infinity, proven: true, tried: 0 }, tooBig, versions: 0, byTrips: {}, oneTrip: 0, holds: 1, tried: 0, better: nextUp() }

  // Each try takes longer with more pieces, so past 150 there are fewer.
  if (usual.length > 150) tries = Math.max(24, Math.round(tries * (150 / usual.length) ** 2))
  const plan = pack(usual, vehicle, { tries, seed })
  let tried = plan.tried
  onPlan?.(plan)
  const unsure = lines.filter((l) => !settled(l) || l.count[0] !== l.count[1])
  const byTrips: Record<number, number> = {}
  const versions = unsure.length ? VERSIONS : 1
  const seen: { trips: number; at: Map<string, number>; n: Map<string, number> }[] = []

  if (!unsure.length) byTrips[plan.trips.length] = 1
  else {
    const r = random(seed + 7)
    for (let i = 0; i < versions; i++) {
      // Two draws averaged: near the usual size most of the time, now and then an extreme.
      const at = new Map(lines.map((l) => [l.id, l.picked ?? (settled(l) ? 1 : r() + r())]))
      const n = new Map(lines.map((l) => [l.id, l.count[0] + Math.floor(r() * (l.count[1] - l.count[0] + 1))]))
      const trial = pieces(lines, (l) => at.get(l.id)!, (l) => n.get(l.id)!)
      const p = trial.every((x) => fits(x, vehicle)) ? pack(trial, vehicle, { tries: Math.ceil(tries / 12), seed: seed + i }) : null
      tried += p?.tried ?? 0
      const trips = p?.trips.length || Infinity
      byTrips[trips] = (byTrips[trips] ?? 0) + 1
      seen.push({ trips, at, n })
      onVersion?.(i + 1, tried)
    }
  }
  const share = (test: (t: number) => boolean) => Object.entries(byTrips).reduce((sum, [t, c]) => sum + (test(+t) ? c : 0), 0) / versions
  const oneTrip = share((t) => t === 1)
  const holds = share((t) => t <= plan.trips.length)

  // Which unsure size goes hand in hand with the answer changing?
  let question: Question | undefined
  if (unsure.length && Object.keys(byTrips).length > 1) {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
    const trips = seen.map((s) => (s.trips === Infinity ? 9 : s.trips))
    const sway = (xs: number[]) => {
      const mx = mean(xs), mt = mean(trips)
      const top = xs.reduce((sum, x, i) => sum + (x - mx) * (trips[i] - mt), 0)
      const bottom = Math.sqrt(xs.reduce((s, x) => s + (x - mx) ** 2, 0) * trips.reduce((s, t) => s + (t - mt) ** 2, 0))
      return bottom ? top / bottom : 0
    }
    const doubts = [
      ...lines.filter((l) => !settled(l)).map((l) => ({ l, r: sway(seen.map((s) => s.at.get(l.id)!)), count: false })),
      ...lines.filter((l) => l.count[1] - l.count[0] > 1).map((l) => ({ l, r: sway(seen.map((s) => s.n.get(l.id)!)), count: true })),
    ].sort((a, b) => b.r - a.r)
    const [most] = doubts
    if (most && most.r > 0.2) {
      const { l } = most
      if (most.count) {
        const counts = [l.count[0], middle(l), l.count[1]] as const
        question = { line: l.id, ask: `How many ${l.plural} is it, roughly?`, answers: [`${counts[0]}`, `${counts[1]}`, `${counts[2]}`], counts }
      } else question = { line: l.id, ask: `What ${middle(l) > 1 ? `are the ${l.plural}` : `is the ${l.name}`} like?`, answers: l.tell ?? kind(l.kind).tell }
    }
  }
  const better = plan.trips.length > 1 ? nextUp() : undefined
  const pair = plan.trips.length > 1 ? clash(usual, vehicle) : undefined
  return { vehicle, plan, tooBig, versions, byTrips, oneTrip, holds, question, tried, better, clash: pair && [pair[0].name, pair[1].name] }
}

/** The headline. It gets less certain as the evidence does. */
export function headline(v: Verdict): string {
  if (v.tooBig.length) return `No. The ${v.tooBig[0].name} won’t go in.`
  const trips = v.plan.trips.length
  if (v.vehicle.once) {
    if (v.oneTrip === 1) return 'Yes. It all fits.'
    if (v.oneTrip >= 0.85) return 'Almost certainly.'
    if (v.oneTrip >= 0.55) return 'Probably, but it’s tight.'
    if (v.oneTrip >= 0.3) return 'Only if your things are small.'
    return v.oneTrip > 0 || !v.plan.proven ? 'Probably not.' : 'No. It won’t all fit.'
  }
  if (trips === 1) {
    if (v.versions === 1 || v.oneTrip === 1) return 'Yes. One trip.'
    if (v.oneTrip >= 0.85) return 'Almost certainly one trip.'
    if (v.oneTrip >= 0.55) return 'Probably one trip.'
    return 'One trip, if your things aren’t on the big side.'
  }
  if (!trips) return 'No way to load it was found.'
  const n = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][trips] ?? String(trips)
  if (v.oneTrip >= 0.3) return `${n} trips, unless your things are small.`
  // “No” is only for when one trip is impossible, not for when it wasn’t found.
  if (v.oneTrip > 0 || !v.plan.proven) return `Probably ${n.toLowerCase()} trips.`
  return v.holds >= 0.85 ? `No. ${n} trips.` : `${n} trips, maybe more.`
}
