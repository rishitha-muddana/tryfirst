import type { Piece, Placed, Size, Turn, Vehicle } from './types.ts'

/** Share of a piece’s underside that must rest on something. */
export const SUPPORT = 0.6
/** Pieces up to this weight may sit on things marked “light”, such as a couch. So may another mattress. */
export const LIGHT = 50
/** Moving blankets even out steps this high, so a dresser can rest across two boxes that nearly match. */
export const BLANKET = 2
/** A mattress can be bowed until it is this share of its width. */
export const BEND = 0.88
export const EPS = 1e-6

const UPRIGHT: Turn[] = [[0, 1, 2], [1, 0, 2]]
const TIPPED: Turn[] = [[0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]

/** Every distinct way a piece may be turned. */
export function turns(piece: Pick<Piece, 'size' | 'tips'>): Turn[] {
  const seen = new Set<string>()
  return [...UPRIGHT, ...(piece.tips ? TIPPED : [])].filter((t) => {
    const key = turned(piece.size, t).join()
    return !seen.has(key) && seen.add(key)
  })
}

export const turned = (size: Size, t: Turn): Size => [size[t[0]], size[t[1]], size[t[2]]]

export const volume = (s: Size) => s[0] * s[1] * s[2]

/** `turn` is how the lower piece stands. A couch on its end or a mattress on its edge holds nothing. */
export const canCarry = (below: Piece, turn: Turn, above: Piece) =>
  below.top === 'anything' || (below.top === 'light' && turn[2] === 2 && (above.pounds <= LIGHT || !!above.soft))

/** Every shape a piece can go in as. A mattress doesn’t have to be bent, and lying flat it’s thinner. */
export const forms = (piece: Piece, v: Vehicle): Piece[] => { const bent = bowed(piece, v); return bent === piece ? [piece] : [piece, bent] }

/** Low and high corners of a placed piece. */
export function corners({ piece, at, turn }: Placed) {
  const s = turned(piece.size, turn)
  return { lo: at, hi: [at[0] + s[0], at[1] + s[1], at[2] + s[2]] as const }
}

/**
 * Bows a mattress to suit a vehicle. A 60 in queen won’t stand on its edge in a van
 * that is 56 in high until you bend it, which is what people do. It gets 2 in thicker.
 */
export function bowed(piece: Piece, v: Vehicle): Piece {
  if (!piece.bends) return piece
  const [l, w, h] = piece.size
  const to = [v.inside[2], v.inside[1]].find((room) => room < w && room >= w * BEND)
  return to ? { ...piece, bends: false, size: [l, to, h + 2] } : piece
}
