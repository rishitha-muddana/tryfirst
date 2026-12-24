/** Everything is in inches. x runs from the cab to the back door, y across, z up. */
export type Size = readonly [length: number, width: number, height: number]

/** What may rest on top of a piece. */
export type Top = 'anything' | 'light' | 'nothing'

export interface Piece {
  id: string
  /** Pieces of one kind share a group, such as the 20 boxes in “about 20 boxes”. */
  group: string
  kind: string
  name: string
  size: Size
  /** False for things that have to stay upright, such as a fridge. */
  tips: boolean
  /** True for mattresses, which can be bowed to squeeze in. */
  bends?: boolean
  /** Mattresses and box springs spread their weight, so a couch or another mattress can take them. */
  soft?: boolean
  top: Top
  pounds: number
}

export interface Vehicle {
  id: string
  name: string
  inside: Size
  /** The most it is allowed to carry. */
  payload: number
  /** True for something you fill once, such as a car trunk or a closet. It has no second trip. */
  once?: boolean
}

/** `turn[0]` is the side of the piece that lies along the vehicle’s length, and so on. */
export type Turn = readonly [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2]

export interface Placed {
  piece: Piece
  at: readonly [number, number, number]
  turn: Turn
}

/** One vehicle-load, in the order the pieces go in. */
export type Load = Placed[]

export interface Plan {
  trips: Load[]
  /** No plan can use fewer trips than this. */
  atLeast: number
  /** True when `trips.length` equals `atLeast`, so the plan cannot be beaten. */
  proven: boolean
  /** How many complete ways of loading were built and compared. */
  tried: number
}
