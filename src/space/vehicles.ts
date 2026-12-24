import type { Vehicle } from './types.ts'

/** Inside sizes and load limits as U-Haul lists them. See docs/SIZES.md. */
export const vehicles: Vehicle[] = [
  { id: 'van', name: 'Cargo van', inside: [114, 67, 56], payload: 4030 },
  { id: 'truck10', name: '10 ft truck', inside: [119, 75, 73], payload: 2850 },
  { id: 'truck15', name: '15 ft truck', inside: [180, 92, 86], payload: 6385 },
  { id: 'truck20', name: '20 ft truck', inside: [234, 92, 86], payload: 5700 },
]

export const vehicle = (id: string) => {
  const v = vehicles.find((v) => v.id === id)
  if (!v) throw new Error(`Unknown vehicle: ${id}`)
  return v
}
