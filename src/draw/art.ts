import { kind } from '../space/catalog.ts'
import type { Piece } from '../space/types.ts'

/** A block of one color inside a piece, in shares of its length, width and height. */
export interface Part { at: readonly [number, number, number, number, number, number]; color: string; label?: string }

const wood = '#b9743f', darkWood = '#8f5330', steel = '#e4eaf0', ink = '#1b2440'
const p = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string, label?: string): Part => ({ at: [x0, y0, z0, x1, y1, z1], color, label })

const seat = (color: string, cushion: string, seats: number): Part[] => {
  const arm = 0.3 / (seats + 1)
  return [
    p(0, 0, 0.06, 1, 0.26, 1, color), p(0, 0.26, 0.06, arm, 1, 0.68, color), p(1 - arm, 0.26, 0.06, 1, 1, 0.68, color), p(arm, 0.26, 0.06, 1 - arm, 0.96, 0.34, color),
    ...Array.from({ length: seats }, (_, i) => { const w = (1 - 2 * arm) / seats; return p(arm + i * w + 0.006, 0.27, 0.34, arm + (i + 1) * w - 0.006, 1, 0.52, cushion) }),
  ]
}
const drawers = (color: string, knob: string, across: number, down: number): Part[] => [
  p(0, 0, 0.06, 1, 0.94, 1, color),
  ...Array.from({ length: across * down }, (_, i) => { const x = i % across, z = Math.floor(i / across); return p((x + 0.06) / across, 0.94, 0.1 + ((z + 0.05) / down) * 0.86, (x + 0.94) / across, 0.98, 0.1 + ((z + 0.92) / down) * 0.86, color) }),
  ...Array.from({ length: across * down }, (_, i) => { const x = i % across, z = Math.floor(i / across); return p((x + 0.42) / across, 0.98, 0.1 + ((z + 0.42) / down) * 0.86, (x + 0.58) / across, 1, 0.1 + ((z + 0.56) / down) * 0.86, knob) }),
]
const table = (top: string, leg: string): Part[] => [
  p(0.03, 0.05, 0, 0.09, 0.15, 0.9, leg), p(0.91, 0.05, 0, 0.97, 0.15, 0.9, leg), p(0.03, 0.85, 0, 0.09, 0.95, 0.9, leg), p(0.91, 0.85, 0, 0.97, 0.95, 0.9, leg), p(0, 0, 0.9, 1, 1, 1, top),
]

/** What people write on boxes. */
export const SCRAWLS = ['kitchen', 'books', 'misc', 'bath', 'cables??', 'winter', 'fragile!', 'desk', 'toys', 'towels', 'pans', 'photos']

const looks: Record<string, (i: number, piece: Piece) => Part[]> = {
  couch: (_, q) => seat('#e2553f', '#f0705a', q.size[0] > 70 ? 3 : 2),
  armchair: () => seat('#efab1f', '#f8c24a', 1),
  mattress: (_, q) => (q.kind === 'box spring' ? [p(0, 0, 0, 1, 1, 1, '#c3b7d8')] : [p(0, 0, 0, 1, 1, 0.42, '#e6e3f5'), p(0, 0, 0.42, 1, 1, 0.58, '#9d8fe0'), p(0, 0, 0.58, 1, 1, 1, '#f6f4ff')]),
  planks: () => [p(0, 0, 0, 1, 0.48, 0.5, wood), p(0, 0.52, 0, 1, 1, 0.5, darkWood), p(0, 0, 0.5, 1, 0.48, 1, darkWood), p(0, 0.52, 0.5, 1, 1, 1, wood), p(0.2, 0, 1, 0.24, 1, 1.005, '#ffd02e'), p(0.76, 0, 1, 0.8, 1, 1.005, '#ffd02e')],
  fridge: () => [p(0, 0, 0, 1, 0.95, 0.66, steel), p(0, 0, 0.67, 1, 0.95, 1, steel), p(0.1, 0.95, 0.36, 0.16, 1, 0.63, '#8b97a8'), p(0.1, 0.95, 0.7, 0.16, 1, 0.82, '#8b97a8')],
  washer: () => [p(0, 0, 0, 1, 0.96, 1, '#f4f7fa'), p(0.18, 0.96, 0.2, 0.82, 0.98, 0.72, '#9aa8bd'), p(0.27, 0.98, 0.28, 0.73, 1, 0.64, '#3c4a6b'), p(0.08, 0.96, 0.84, 0.92, 0.98, 0.95, '#c7d1de')],
  dresser: (_, q) => drawers(wood, '#f3d9b8', q.size[0] > 45 ? 2 : 1, q.size[2] > 28 ? 3 : 2),
  wardrobe: () => [p(0, 0, 0, 1, 0.95, 1, '#6d8f7c'), p(0.03, 0.95, 0.04, 0.485, 0.98, 0.97, '#7ea38f'), p(0.515, 0.95, 0.04, 0.97, 0.98, 0.97, '#7ea38f')],
  table: (_, q) => (q.kind === 'desk' ? table('#d8a06a', ink) : table(wood, darkWood)),
  chair: (_, q) => { const c = q.kind === 'office chair' ? '#3c4a6b' : '#5f8fd0'; return [p(0.05, 0.05, 0, 0.17, 0.17, 0.46, darkWood), p(0.83, 0.05, 0, 0.95, 0.17, 0.46, darkWood), p(0.05, 0.83, 0, 0.17, 0.95, 0.46, darkWood), p(0.83, 0.83, 0, 0.95, 0.95, 0.46, darkWood), p(0, 0, 0.46, 1, 1, 0.54, c), p(0, 0, 0.54, 1, 0.12, 1, c)] },
  tv: (_, q) => [p(0, 0, 0, 1, 0.7, 1, ink), p(0.04, 0.7, 0.06, 0.96, 1, 0.94, q.kind === 'mirror' ? '#bfe0ec' : '#33416b')],
  shelf: () => [p(0, 0, 0, 1, 0.12, 1, darkWood), p(0, 0.12, 0, 0.06, 1, 1, wood), p(0.94, 0.12, 0, 1, 1, 1, wood), ...[0, 0.24, 0.48, 0.72, 0.97].map((z) => p(0.06, 0.12, z, 0.94, 1, z + 0.03, wood))],
  rug: () => [p(0, 0, 0, 0.12, 1, 1, '#c44a83'), p(0.12, 0, 0, 0.18, 1, 1, '#ffd9e8'), p(0.18, 0, 0, 0.82, 1, 1, '#c44a83'), p(0.82, 0, 0, 0.88, 1, 1, '#ffd9e8'), p(0.88, 0, 0, 1, 1, 1, '#c44a83')],
  lamp: () => [p(0.2, 0.2, 0, 0.8, 0.8, 0.03, ink), p(0.45, 0.45, 0.03, 0.55, 0.55, 0.76, ink), p(0, 0, 0.76, 1, 1, 1, '#ffe7a3')],
  bike: () => [p(0, 0.42, 0, 0.34, 0.58, 0.55, '#27506b'), p(0.66, 0.42, 0, 1, 0.58, 0.55, '#27506b'), p(0.17, 0.45, 0.55, 0.83, 0.55, 0.64, '#17a2a2'), p(0.42, 0.45, 0.2, 0.52, 0.55, 0.55, '#17a2a2'), p(0.24, 0.32, 0.8, 0.44, 0.68, 0.87, ink), p(0.31, 0.45, 0.64, 0.36, 0.55, 0.8, '#17a2a2'), p(0.76, 0, 0.93, 0.81, 1, 1, ink), p(0.76, 0.45, 0.64, 0.81, 0.55, 0.93, '#17a2a2')],
  plant: () => [p(0.22, 0.22, 0, 0.78, 0.78, 0.36, '#d9683f'), p(0.12, 0.12, 0.42, 0.88, 0.88, 0.76, '#2f9a62'), p(0.26, 0.26, 0.76, 0.74, 0.74, 1, '#46b97b'), p(0.45, 0.45, 0.36, 0.55, 0.55, 0.42, darkWood)],
  box: (i, q) => {
    if (q.kind === 'suitcase') return [p(0, 0, 0.05, 1, 1, 0.95, '#7657d6'), p(0.3, 0.35, 0.95, 0.7, 0.65, 1, ink)]
    if (q.kind === 'bag') return [p(0, 0, 0, 1, 1, 0.9, '#3a4560'), p(0.35, 0.35, 0.9, 0.65, 0.65, 1, '#ffd02e')]
    if (q.kind === 'microwave') return [p(0, 0, 0, 1, 0.94, 1, '#cfd8e2'), p(0.05, 0.94, 0.1, 0.7, 1, 0.9, ink)]
    const tone = ['#d9a566', '#d29c5b', '#dfae72'][i % 3]
    return [p(0, 0, 0, 1, 1, 1, tone, SCRAWLS[i % SCRAWLS.length])]
  },
}
export const parts = (piece: Piece, i = 0) => (looks[kind(piece.kind).look] ?? looks.box)(i, piece)
