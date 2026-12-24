import { clock } from '../time/judge.ts'
import type { Day, Plan, Slot, Step } from '../time/types.ts'
import { shade } from './iso.ts'

type Ctx = CanvasRenderingContext2D
export interface Area { x: number; y: number; w: number; h: number }

const COLORS = ['#ef6a52', '#f2b632', '#3fae78', '#9a83ee', '#2fb3b3', '#e0679d', '#7fa9e6', '#d08a52', '#b9c94a', '#c9a6e8']
/** What a step is colored by: its dish, stop or load, or else whoever does it. */
export const belongs = (s: Step, day: Day) => (s.place || new Set(day.steps.map((o) => o.part)).size < day.steps.length ? s.part : s.uses[s.uses.length - 1] ?? s.part)
/** One color for each, the same everywhere it’s drawn. */
export function colors(day: Day): Map<string, string> {
  return new Map([...new Set(day.steps.map((s) => belongs(s, day)))].map((p, i) => [p, COLORS[i % COLORS.length]]))
}

const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
export interface Lane { name: string; rows: Slot[][] }

/** Who or what is busy when. A step that uses two things is on both lanes, and one that uses none is on its own. */
export function lanes(plan: Plan, day: Day): Lane[] {
  const things = Object.keys(day.room).filter((t) => day.steps.some((s) => s.uses.includes(t)))
  const rows = (slots: Slot[]) => {
    const out: Slot[][] = []
    for (const s of [...slots].sort((a, b) => a.start - b.start)) {
      const free = out.find((r) => r[r.length - 1].end <= s.start)
      if (free) free.push(s); else out.push([s])
    }
    return out
  }
  const all = things.map((t): Lane => ({ name: upper(t), rows: rows(plan.slots.filter((s) => s.step.uses.includes(t))) }))
  const alone = plan.slots.filter((s) => !s.step.uses.length)
  if (alone.length) all.push({ name: 'Resting', rows: rows(alone) })
  return all
}

export interface LaneLook { now: number; font?: number; names?: number; alpha?: number }

/** The plan as a chart: one lane for each thing that can be busy, and a line for the time. */
export function drawLanes(ctx: Ctx, a: Area, plan: Plan, day: Day, { now, font = 13, names = font * 5.6 }: LaneLook) {
  const list = lanes(plan, day), tint = colors(day)
  const count = list.reduce((n, l) => n + l.rows.length, 0)
  if (!count) return
  const end = Math.max(plan.finish, day.by ?? 0), from = day.start
  const top = font * 2, gap = font * 0.5
  const row = Math.min(font * 3, (a.h - top - gap * (list.length - 1)) / count)
  const px = (m: number) => a.x + names + ((m - from) / (end - from)) * (a.w - names)
  const height = top + row * count + gap * (list.length - 1), body = '"Atkinson Hyperlegible Next Variable"'
  ctx.save()
  ctx.textBaseline = 'middle'
  // Hours along the top.
  const every = [15, 30, 60, 120, 180].find((n) => (n / (end - from)) * (a.w - names) > font * 5) ?? 240
  ctx.font = `400 ${font}px ${body}`; ctx.textAlign = 'center'
  for (let m = Math.ceil(from / every) * every; m <= end; m += every) {
    ctx.fillStyle = 'rgba(205,215,251,.22)'; ctx.fillRect(px(m) - 0.5, a.y + top, 1, height - top)
    if (day.by !== undefined && Math.abs(px(m) - px(day.by)) < font * 7) continue
    ctx.fillStyle = '#cdd7fb'; ctx.fillText(clock(m).replace(':00', ''), Math.min(Math.max(px(m), a.x + names + font), a.x + a.w - font * 1.6), a.y + font * 0.7)
  }
  if (day.by !== undefined && end > day.by) { ctx.fillStyle = 'rgba(240,51,27,.45)'; ctx.fillRect(px(day.by), a.y + top, px(end) - px(day.by), height - top) }
  let y = a.y + top
  for (const lane of list) {
    ctx.font = `700 ${font}px ${body}`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'
    ctx.save(); ctx.beginPath(); ctx.rect(a.x, y - font, names - font * 0.4, row * lane.rows.length + 2 * font); ctx.clip()
    ctx.fillText(lane.name, a.x, y + (row * lane.rows.length) / 2); ctx.restore()
    for (const slots of lane.rows) {
      ctx.fillStyle = 'rgba(20,32,90,.45)'; ctx.fillRect(a.x + names, y + 1, a.w - names, row - 2)
      for (const s of slots) {
        const x0 = px(s.start), x1 = px(s.end), w = Math.max(2, x1 - x0 - 1.5), color = tint.get(belongs(s.step, day))!
        const begun = now >= s.start
        ctx.globalAlpha = begun ? 1 : 0.42
        const lip = Math.min(4, row * 0.14)
        ctx.fillStyle = color; ctx.fillRect(x0, y + 1, w, row - 2)
        ctx.fillStyle = shade(color, 0.35); ctx.fillRect(x0, y + 1, w, lip)
        ctx.globalAlpha = 1
        const fits = (t: string) => ctx.measureText(t).width < w - font * 0.7
        ctx.font = `600 ${font}px ${body}`
        const short = [s.step.name, upper(s.step.part), s.step.name.split(' ')[0]].find(fits)
        if (short && row > font * 1.15) {
          ctx.fillStyle = begun ? '#161f42' : '#fff'
          ctx.fillText(short, x0 + font * 0.35, y + row / 2 + lip / 2)
        }
      }
      y += row
    }
    y += gap
  }
  if (day.by !== undefined) {
    const x = px(day.by)
    ctx.strokeStyle = plan.finish > day.by ? '#ff8a75' : '#fff'; ctx.lineWidth = Math.max(2, font * 0.14); ctx.setLineDash([font * 0.4, font * 0.3])
    ctx.beginPath(); ctx.moveTo(x, a.y + top * 0.72); ctx.lineTo(x, a.y + height); ctx.stroke(); ctx.setLineDash([])
    ctx.font = `700 ${font}px ${body}`; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'
    ctx.fillText(`by ${clock(day.by)}`, x + (end > day.by + (end - from) * 0.1 ? font * 2 : 0), a.y + font * 0.7)
  }
  if (now >= from && now <= end) {
    const x = px(now)
    ctx.fillStyle = '#ffd02e'; ctx.fillRect(x - Math.max(1.5, font * 0.1), a.y + top * 0.8, Math.max(3, font * 0.2), height - top * 0.8)
  }
  ctx.restore()
}

/** What is going on at one moment. */
export const during = (plan: Plan, now: number) => plan.slots.filter((s) => s.start <= now && s.end > now)
export const done = (plan: Plan, now: number) => plan.slots.filter((s) => s.end <= now)

/** A small sign pointing at something. */
export function tag(ctx: Ctx, words: string, x: number, y: number, size: number, fill = '#161f42', color = '#fff') {
  ctx.save()
  ctx.font = `600 ${size}px "Atkinson Hyperlegible Next Variable"`
  const w = ctx.measureText(words).width + size * 1.1, h = size * 1.75
  ctx.fillStyle = fill
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h - size * 0.5, w, h, size * 0.35); ctx.fill()
  ctx.beginPath(); ctx.moveTo(x - size * 0.45, y - size * 0.55); ctx.lineTo(x + size * 0.45, y - size * 0.55); ctx.lineTo(x, y); ctx.closePath(); ctx.fill()
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(words, x, y - size * 0.5 - h / 2 + size * 0.05)
  ctx.restore()
}
