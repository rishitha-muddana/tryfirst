import { clock } from '../time/judge.ts'
import type { Day, Plan } from '../time/types.ts'
import { drawKitchen, kitchenCamera } from './kitchen.ts'
import { drawLanes, lanes } from './lanes.ts'
import { drawTown, townCamera } from './town.ts'

export type Setting = 'kitchen' | 'town' | 'plain'
/** The pretend place that suits a day. */
export function settingOf(day: Day): Setting {
  const places = new Set(day.steps.map((s) => s.place).filter(Boolean))
  if (places.size && places.size <= 8 && day.steps.every((s) => s.place)) return 'town'
  return day.steps.some((s) => s.uses.includes('oven') || s.uses.includes('burner')) ? 'kitchen' : 'plain'
}

/** The whole view at one moment: the place, the chart under it and the time. */
export function drawDay(ctx: CanvasRenderingContext2D, width: number, height: number, plan: Plan, day: Day, now: number) {
  const setting = settingOf(day), small = width < 560, pad = small ? 12 : 24
  const list = lanes(plan, day), rows = list.reduce((n, l) => n + l.rows.length, 0)
  const font = setting === 'plain' ? (small ? 12 : 16) : small ? 10 : 13
  const tall = plan.slots.length ? Math.min(height * (setting === 'plain' ? 0.84 : setting === 'town' ? 0.2 : 0.42), font * 2 + rows * font * (setting === 'plain' ? 3 : 2.1) + (list.length - 1) * font * 0.5) : 0
  const top = small ? 44 : 60
  const area = [pad, top, width - 2 * pad, height - tall - top - 24] as const
  if (setting === 'kitchen') drawKitchen(ctx, kitchenCamera(day, ...area), plan, day, now, { size: small ? 10 : 13 })
  if (setting === 'town') drawTown(ctx, townCamera(...area), plan, day, now, { size: small ? 10 : 13 })
  if (tall) drawLanes(ctx, { x: pad, y: setting === 'plain' ? top + 26 : height - tall - 12, w: width - 2 * pad, h: tall }, plan, day, { now, font })
  ctx.save()
  ctx.font = `800 ${small ? 26 : 38}px "Anybody Variable"`; ctx.fontStretch = 'condensed'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'
  ctx.fillText(clock(now), pad, small ? 12 : 20)
  ctx.restore()
}
