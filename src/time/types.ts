/** Times are minutes since midnight, so 4:30 pm is 990. */
export interface Step {
  id: string
  name: string
  /** What it belongs to, such as one dish or one stop. */
  part: string
  minutes: number
  /** Shared things it keeps busy the whole time, such as the oven or you. */
  uses: readonly string[]
  /** Steps that have to be finished first. */
  after: readonly string[]
  /** Where you have to be. */
  place?: string
  /** It has to happen between these. */
  opens?: number
  closes?: number
  /** It has to begin exactly then, like a school pickup. */
  fixed?: number
}

export interface Day {
  start: number
  /** When everything has to be done. */
  by?: number
  /** How many steps can use each shared thing at once. */
  room: Readonly<Record<string, number>>
  steps: readonly Step[]
  /** Where you set out from, and where you have to end up. */
  from?: string
  to?: string
  travel: (a: string, b: string) => number
  /** True when things should be done close to the end, like food that’s best hot. */
  fresh?: boolean
}

export interface Slot { step: Step; start: number; end: number }

export interface Plan {
  slots: Slot[]
  /** When the last thing is done, including the way home. Infinity when no order works. */
  finish: number
  /** True when no order can finish sooner. */
  proven: boolean
  /** Plans built, plus the ones dropped part-way because they had already lost. */
  tried: number
}
