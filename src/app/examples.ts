import trunk from '../../examples/car-trunk.json'
import stops from '../../examples/five-stops.json'
import laundry from '../../examples/laundry-night.json'
import bathroom from '../../examples/one-bathroom.json'
import type { Sketch } from '../time/judge.ts'
import { parse } from '../world.ts'

export type Mode = 'moving' | 'dinner' | 'errands' | 'own'
export const modes: { id: Mode; name: string; asks: string }[] = [
  { id: 'moving', name: 'Moving day', asks: 'Will it all fit?' },
  { id: 'dinner', name: 'Cooking dinner', asks: 'Will it be ready?' },
  { id: 'errands', name: 'Running errands', asks: 'Will I be back in time?' },
  { id: 'own', name: 'Your own question', asks: 'Will it work?' },
]

/** `first` is a real first answer, saved in the benchmark. Only questions from there have one. */
export const moves: { name: string; text: string; first?: number }[] = [
  { name: 'Couch and armchair', first: 1, text: 'A couch 90 x 38 x 35, an armchair 34 x 36 x 37, a queen mattress 80 x 60 x 9, a rug 67 x 8 x 8 and 5 boxes 18 x 18 x 24. Will it all go in one trip with a cargo van?' },
  { name: 'My one-bedroom', text: 'I’m moving out of my one-bedroom with a 10 ft truck. Will it take one trip?' },
  { name: 'Just boxes', text: 'I have about 45 boxes. Will they fit in a cargo van?' },
  { name: 'A fridge', text: 'A fridge, a small desk and a few boxes, in a cargo van' },
  { name: 'Something odd', text: 'A kayak, a loveseat, a twin bed and 10 to 15 boxes, 10 ft truck' },
]

/** Question 38 of the day benchmark, with its driving times. A test keeps the two the same. */
const tight = parse(stops)
export interface DayExample { name: string; text: string; first?: 'yes' | 'no'; sketch?: Sketch }
export const dinners: DayExample[] = [
  { name: 'Sunday roast', text: 'Roast chicken, mashed potatoes, stuffing, green beans and an apple pie. I have one oven and start at 4. Can it all be ready by 7?' },
  { name: 'Pasta night', text: 'Lasagna, garlic bread, salad and brownies. Start at 4:30, eat at 6:30.' },
  { name: 'Thanksgiving', text: 'Turkey, stuffing, sweet potatoes, rolls, mac and cheese, green beans, gravy and a pumpkin pie, with one oven. Start at 10 am, ready by 4 pm.' },
  { name: 'Something odd', text: 'Jollof rice, moi moi, salmon and a salad. Start at 5, ready by 6:30.' },
]
export const errands: DayExample[] = [
  { name: 'Five stops', first: 'no', sketch: tight.kind === 'time' ? tight.sketch : undefined, text: tight.question },
  { name: 'School pickup', text: 'Bank (closes at 4), post office, groceries, pharmacy, and pick up the kids at 3:15. I leave at 1:30. Home by 4:30?' },
  { name: 'Lunch break', text: 'Library, get gas and the bank, each about 10 minutes apart. Leave at noon, back by 1.' },
]
export const owns: { name: string; world: unknown }[] = [
  { name: 'One bathroom, four people', world: bathroom },
  { name: 'Laundry night', world: laundry },
  { name: 'Packing the car', world: trunk },
]
