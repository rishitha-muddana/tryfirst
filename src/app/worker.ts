import { judge as judgeSpace, type Verdict as SpaceVerdict } from '../space/judge.ts'
import type { Line } from '../space/read.ts'
import type { Plan as SpacePlan, Vehicle } from '../space/types.ts'
import { judge as judgeTime, type Sketch, type Verdict as TimeVerdict } from '../time/judge.ts'
import type { Day, Plan as TimePlan } from '../time/types.ts'

export interface Jobs {
  space: { ask: { lines: Line[]; vehicle: Vehicle }; plan: SpacePlan; verdict: SpaceVerdict }
  // The driving times are a function, which can’t be sent, so the plan travels without its day.
  time: { ask: { sketch: Sketch }; plan: TimePlan; verdict: Omit<TimeVerdict, 'day'> & { day: Omit<Day, 'travel'> } }
}
export type Kind = keyof Jobs
export type Ask = { [K in Kind]: { id: number; kind: K } & Jobs[K]['ask'] }[Kind]
export type Reply<K extends Kind> = { id: number } & ({ plan: Jobs[K]['plan'] } | { done: number; tried: number } | { verdict: Jobs[K]['verdict'] })

// Trying things out is heavy work, so it happens away from the page and never freezes it.
self.onmessage = ({ data: ask }: MessageEvent<Ask>) => {
  const { id } = ask
  const send = (r: Reply<'space'> | Reply<'time'>) => self.postMessage(r)
  const onVersion = (done: number, tried: number) => send({ id, done, tried })
  if (ask.kind === 'space') send({ id, verdict: judgeSpace(ask.lines, ask.vehicle, { onPlan: (plan) => send({ id, plan }), onVersion }) })
  else {
    const { day: { travel: _, ...day }, ...verdict } = judgeTime(ask.sketch, { onPlan: (plan) => send({ id, plan }), onVersion })
    send({ id, verdict: { ...verdict, day } })
  }
}
