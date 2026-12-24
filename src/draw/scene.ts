import type { Load, Piece, Vehicle } from '../space/types.ts'
import { drawPieces, drawVan, drawVanFront, frame, type Actor, type Camera } from './iso.ts'

export const GROUND = -22
const ease = (k: number) => 1 - (1 - k) ** 3

/** Lines things up on the ground behind the van, two abreast. */
export function waiting(pieces: Piece[], v: Vehicle): { at: [number, number, number]; piece: Piece }[] {
  let x = v.inside[0] + (v.once ? 10 : 34), y = 0, deep = 0
  return pieces.map((piece) => {
    if (y && y + piece.size[1] > v.inside[1] + 12) { x += deep + 8; y = 0; deep = 0 }
    const spot = { piece, at: [x, y, v.once ? -2 : GROUND] as [number, number, number] }
    y += piece.size[1] + 8
    deep = Math.max(deep, piece.size[0])
    return spot
  })
}

export interface Scene {
  vehicle: Vehicle
  load: Load
  /** How many pieces are in. 3.5 means the fourth is halfway through the door. */
  loaded: number
  /** Pieces standing outside. */
  outside?: Piece[]
  /** Painted red: the ones that can’t come. */
  stuck?: boolean
  /** How much of the space outside to keep in view, in inches. */
  room?: number
}

export function drawScene(ctx: CanvasRenderingContext2D, width: number, height: number, s: Scene, camera?: Camera) {
  const c = camera ?? frame(s.vehicle, width, height, { behind: s.room ?? 0 })
  const actors: Actor[] = []
  s.load.forEach((p, index) => {
    const k = Math.min(1, s.loaded - index)
    if (k > 0) actors.push({ ...p, index, at: [p.at[0] + (1 - ease(k)) * 90, p.at[1], p.at[2]], alpha: Math.min(1, k * 3) })
  })
  waiting(s.outside ?? [], s.vehicle).forEach(({ piece, at }, i) => actors.push({ piece, at, turn: [0, 1, 2], index: s.load.length + i, tint: s.stuck ? '#e2412c' : undefined }))
  drawVan(ctx, c, s.vehicle)
  const inside = (a: Actor) => a.index < s.load.length
  drawPieces(ctx, c, actors.filter(inside))
  drawVanFront(ctx, c, s.vehicle)
  drawPieces(ctx, c, actors.filter((a) => !inside(a)))
  return c
}
