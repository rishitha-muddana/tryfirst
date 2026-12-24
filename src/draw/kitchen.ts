import type { Day, Plan } from '../time/types.ts'
import { block, face, paintOrder, project, shade, type Box, type Camera } from './iso.ts'
import { colors, done, during, tag } from './lanes.ts'

type Ctx = CanvasRenderingContext2D
interface Part { box: Box; color: string; after?: () => void }

const DEEP = 124, STOVE = 34, COUNTER = 36, BACK = 28
const ovens = (day: Day) => Math.min(3, day.room.oven ?? 1)
/** The room gets wider with every extra oven. */
const wide = (day: Day) => 142 + (ovens(day) - 1) * (STOVE + 2)

/** Fits the room into an area of the screen. */
export function kitchenCamera(day: Day, x: number, y: number, w: number, h: number): Camera {
  const W = wide(day), C = Math.cos(Math.PI / 6)
  const left = -DEEP * C, right = W * C, top = -64, bottom = (W + DEEP) / 2 + 8
  const scale = Math.min(w / (right - left), h / (bottom - top))
  return { scale, x: x + w / 2 - ((left + right) / 2) * scale, y: y + h / 2 - ((top + bottom) / 2) * scale }
}

/** A cook made of blocks. */
const cook = (x: number, y: number, shirt: string): Part[] => [
  { box: [x, y, 0, x + 9, y + 7, 22], color: '#33416b' }, { box: [x - 1, y, 22, x + 10, y + 7, 42], color: shirt },
  { box: [x + 1, y + 0.5, 42, x + 8, y + 6.5, 51], color: '#c98d63' }, { box: [x + 0.4, y, 51, x + 8.6, y + 7, 56], color: '#f7f9fd' },
]

/** The pretend kitchen at one moment: what’s in the oven, on the stove, on the board and on the table. */
export function drawKitchen(ctx: Ctx, c: Camera, plan: Plan, day: Day, now: number, { size = 13, tags = true } = {}) {
  const q = (x: number, y: number, z: number) => project(c, x, y, z)
  const W = wide(day), line = 'rgba(20,28,64,.45)', lw = Math.max(0.8, c.scale * 0.5)
  const tint = colors(day), busy = during(plan, now), signs: (() => void)[] = []
  const point = (words: string, x: number, y: number, z: number, part: string) => signs.push(() => { if (tags) { const [a, b] = q(x, y, z); tag(ctx, words, a, b, size, tint.get(part), '#161f42') } })
  const upper = (s: string) => s[0].toUpperCase() + s.slice(1)

  // The room.
  face(ctx, [q(-4, 6, -6), q(W + 8, 6, -6), q(W + 8, DEEP + 10, -6), q(-4, DEEP + 10, -6)], 'rgba(9,18,58,.32)')
  block(ctx, c, [-3, -3, -5, W, DEEP, 0], '#e6ebf4')
  face(ctx, [q(0, 0, 0), q(W, 0, 0), q(W, 0, 60), q(0, 0, 60)], '#f3e3c4', line, lw)
  face(ctx, [q(0, 0, 0), q(0, DEEP, 0), q(0, DEEP, 60), q(0, 0, 60)], '#e6d0a6', line, lw)
  face(ctx, [q(-3, -3, 60), q(W, -3, 60), q(W, 0, 60), q(0, 0, 60), q(0, DEEP, 60), q(-3, DEEP, 60)], '#fffaf0', line, lw)
  ctx.strokeStyle = 'rgba(70,90,140,.18)'; ctx.lineWidth = lw; ctx.beginPath()
  for (let x = 14; x < W; x += 14) { ctx.moveTo(...q(x, 0, 0)); ctx.lineTo(...q(x, DEEP, 0)) }
  for (let y = 14; y < DEEP; y += 14) { ctx.moveTo(...q(0, y, 0)); ctx.lineTo(...q(W, y, 0)) }
  ctx.stroke()
  // A window on the left wall that gets darker towards evening.
  const dusk = Math.min(1, Math.max(0, (now - 16 * 60) / 240))
  face(ctx, [q(0, 50, 28), q(0, 84, 28), q(0, 84, 52), q(0, 50, 52)], shade('#9fd3ee', -0.75 * dusk), '#fffaf0', lw * 3)

  const parts: Part[] = []
  const add = (box: Box, color: string, after?: () => void) => parts.push({ box, color, after })
  // Fridge and counters along the back wall.
  add([3, 1, 0, 29, 27, 58], '#eef2f7', () => { face(ctx, [q(3, 27, 38), q(29, 27, 38), q(29, 27, 39), q(3, 27, 39)], line); face(ctx, [q(6, 27, 42), q(8, 27, 42), q(8, 27, 52), q(6, 27, 52)], '#8b97a8') })
  const first = 54, last = first + ovens(day) * (STOVE + 2)
  add([30, 1, 0, first - 1, BACK, COUNTER], '#c98a55'); add([30, 1, COUNTER, first - 1, BACK + 1, COUNTER + 2], '#f7f2e6')
  add([last, 1, 0, W - 2, BACK, COUNTER], '#c98a55'); add([last, 1, COUNTER, W - 2, BACK + 1, COUNTER + 2], '#f7f2e6')

  // Ovens, with whatever is baking behind the glass.
  const baking = busy.filter((s) => s.step.uses.includes('oven'))
  for (let i = 0; i < ovens(day); i++) {
    const x = first + i * (STOVE + 2), s = baking[i]
    add([x, 1, 0, x + STOVE, BACK, COUNTER + 1], '#56617f', () => {
      const glass = (x0: number, x1: number, z0: number, z1: number, fill: string) => face(ctx, [q(x + x0, BACK, z0), q(x + x1, BACK, z0), q(x + x1, BACK, z1), q(x + x0, BACK, z1)], fill)
      glass(3, STOVE - 3, 5, 26, '#232c4d'); glass(5, STOVE - 5, 7, 24, s ? '#ff9d2e' : '#39456c')
      if (s) { glass(6, STOVE - 6, 10, 11, '#8a4a12'); glass(9, STOVE - 9, 11, 19, tint.get(s.step.part)!); glass(9, STOVE - 9, 17.5, 19, shade(tint.get(s.step.part)!, 0.4)) }
      glass(4, STOVE - 4, 28, 29.5, '#c9d3e0')
      for (let k = 0; k < 4; k++) glass(5 + k * 7, 8 + k * 7, 31.5, 34, k === 0 && s ? '#ffd02e' : '#c9d3e0')
      if (i === 0) for (const [bx, by] of rings(first)) { ctx.beginPath(); for (let a = 0; a < 24; a++) { const p = q(bx + Math.cos((a / 12) * Math.PI) * 5.4, by + Math.sin((a / 12) * Math.PI) * 5.4, COUNTER + 1); if (a) ctx.lineTo(...p); else ctx.moveTo(...p) } ctx.closePath(); ctx.fillStyle = '#232c4d'; ctx.fill() }
    })
    if (s) point(upper(s.step.part), x + STOVE / 2, BACK, 24, s.step.part)
  }

  // Pots on the stove.
  const boiling = busy.filter((s) => s.step.uses.includes('burner')), spots = rings(first)
  boiling.slice(0, 4).forEach((s, i) => {
    const [x, y] = spots[i], z = COUNTER + 1.2, color = tint.get(s.step.part)!
    add([x - 5, y - 4.5, z, x + 5, y + 4.5, z + 7], '#b8c3d4', () => face(ctx, [q(x - 4, y - 3.5, z + 7), q(x + 4, y - 3.5, z + 7), q(x + 4, y + 3.5, z + 7), q(x - 4, y + 3.5, z + 7)], color))
    // Steam that drifts with the clock.
    signs.unshift(() => { for (let k = 0; k < 3; k++) { const up = (now * 0.35 + k / 3) % 1, [a, b] = q(x + Math.sin(now * 0.6 + k * 2) * 2, y, z + 9 + up * 16); ctx.beginPath(); ctx.arc(a, b, c.scale * (1.6 + up * 2.4), 0, 7); ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - up)})`; ctx.fill() } })
    if (!s.step.uses.includes('you')) point(upper(s.step.part), x, y, z + 9 + (i % 2) * 7, s.step.part)
  })

  // The island, where the hands-on work happens.
  const ix = 44, iy = 66
  add([ix, iy, 0, ix + 62, iy + 24, 32], '#7ea38f'); add([ix - 2, iy - 2, 32, ix + 64, iy + 26, 35], '#f7f2e6')
  const hands = busy.filter((s) => s.step.uses.includes('you')), cooks = Math.max(1, day.room.you ?? 1)
  let board = 0
  for (let i = 0; i < Math.min(3, cooks); i++) {
    const s = hands[i], shirt = ['#ffd02e', '#e2553f', '#17a2a2'][i], stove = s?.step.uses.includes('burner')
    const sway = s ? Math.sin(now * 2.2 + i) * 1.1 : 0
    if (stove) parts.push(...cook(first + 12 + i * 12 + sway, BACK + 5, shirt))
    else {
      const x = ix + 8 + board++ * 24
      parts.push(...cook(x + 3 + sway, iy - 13, shirt))
      if (s) {
        const color = tint.get(s.step.part)!
        add([x, iy + 4, 35, x + 18, iy + 16, 36], '#b9743f'); add([x + 3, iy + 6, 36, x + 10, iy + 13, 40], color); add([x + 11.5, iy + 7, 36, x + 15, iy + 11, 38], shade(color, 0.3))
      }
    }
    if (s) point(s.step.name, stove ? first + 16 + i * 12 : ix + 15 + (board - 1) * 24, stove ? BACK + 8 : iy - 9, 58, s.step.part)
  }

  // The table fills up as dishes come out.
  const tx = 24, ty = DEEP - 24
  for (const [x, y] of [[tx + 2, ty + 2], [tx + 90, ty + 2], [tx + 2, ty + 15], [tx + 90, ty + 15]]) add([x, y, 0, x + 3, y + 3, 24], '#8f5330')
  add([tx, ty, 24, tx + 96, ty + 20, 27], '#b9743f')
  const last_ = new Map(day.steps.map((s) => [s.part, Math.max(...plan.slots.filter((o) => o.step.part === s.part).map((o) => o.end))]))
  const resting = new Set(busy.filter((s) => !s.step.uses.length).map((s) => s.step.part))
  const plated = !plan.slots.length ? [] : [...last_].filter(([part, end]) => end <= now || resting.has(part)).map(([part]) => part)
  const order = [...last_].sort((a, b) => a[1] - b[1]).map(([p]) => p), room = 96 / Math.max(5, order.length)
  for (const part of plated) {
    const i = order.indexOf(part), x = tx + 2 + i * room, d = Math.min(13, room - 3), color = tint.get(part)!
    add([x, ty + 3, 27, x + d, ty + 16, 28], '#ffffff'); add([x + 1.5, ty + 5, 28, x + d - 1.5, ty + 14, 33], color)
    if (resting.has(part)) point(`${upper(part)}, resting`, x + d / 2, ty + 9, 35, part)
  }
  for (const i of paintOrder(parts.map((p) => p.box))) { block(ctx, c, parts[i].box, parts[i].color); parts[i].after?.() }
  signs.forEach((s) => s())
  return { finished: done(plan, now).length }
}
const rings = (x: number): [number, number][] => [[x + 9, 20.5], [x + 25, 20.5], [x + 9, 8.5], [x + 25, 8.5]]
