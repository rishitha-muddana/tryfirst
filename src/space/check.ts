import { BLANKET, canCarry, corners, EPS, SUPPORT } from './rules.ts'
import type { Load, Vehicle } from './types.ts'

/**
 * Checks a finished load from scratch and lists everything wrong with it.
 *
 * This shares no search code with the packer. The packer could have a bug and
 * still produce a confident plan; nothing reaches the screen without passing here.
 */
export function problems(load: Load, vehicle: Vehicle): string[] {
  const wrong: string[] = []
  const boxes = load.map((p) => ({ ...p, ...corners(p) }))
  const over = (a: (typeof boxes)[0], b: (typeof boxes)[0], axis: number) =>
    Math.min(a.hi[axis], b.hi[axis]) - Math.max(a.lo[axis], b.lo[axis])

  boxes.forEach((a, i) => {
    const name = a.piece.name
    if ([0, 1, 2].some((k) => a.lo[k] < -EPS || a.hi[k] > vehicle.inside[k] + EPS)) wrong.push(`${name} sticks out of the ${vehicle.name}`)
    if (!a.piece.tips && a.turn[2] !== 2) wrong.push(`${name} has to stay upright`)

    let resting = 0
    boxes.forEach((b, j) => {
      if (i === j) return
      const x = over(a, b, 0), y = over(a, b, 1), z = over(a, b, 2)
      if (i < j && x > EPS && y > EPS && z > EPS) wrong.push(`${name} and ${b.piece.name} are in the same place`)
      const gap = a.lo[2] - b.hi[2]
      if (x > EPS && y > EPS && gap > -EPS && gap <= BLANKET + EPS) {
        resting += x * y
        if (!canCarry(b.piece, b.turn, a.piece)) wrong.push(`${name} is resting on ${b.piece.name}`)
        if (j > i) wrong.push(`${name} goes in before ${b.piece.name}, which holds it up`)
      }
      // Something loaded earlier must not stand between this piece and the back door.
      if (j > i && y > EPS && z > EPS && b.hi[0] <= a.lo[0] + EPS) wrong.push(`${name} would block the way for ${b.piece.name}`)
    })
    const base = (a.hi[0] - a.lo[0]) * (a.hi[1] - a.lo[1])
    if (a.lo[2] > EPS && resting < SUPPORT * base - EPS) wrong.push(`${name} is not held up`)
  })

  const pounds = load.reduce((n, p) => n + p.piece.pounds, 0)
  if (pounds > vehicle.payload) wrong.push(`${pounds} lb is over the ${vehicle.payload} lb limit`)
  return wrong
}
