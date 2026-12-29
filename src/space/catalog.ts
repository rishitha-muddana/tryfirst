import type { Size, Top } from './types.ts'

export interface Kind {
  id: string
  name: string
  plural: string
  /** Words people use for it. The longest match wins. */
  words: string[]
  /** A small, usual and large one. */
  sizes: readonly [Size, Size, Size]
  /** How to tell which one you have without a tape measure. */
  tell: readonly [string, string, string]
  tips: boolean
  top: Top
  pounds: number
  look: string
}

const k = (id: string, plural: string, words: string, sizes: Kind['sizes'], tell: Kind['tell'], tips: boolean, top: Top, pounds: number, look = id): Kind => ({
  id, name: id, plural, words: [id, plural, ...words.split(',').map((w) => w.trim()).filter(Boolean)], sizes, tell, tips, top, pounds, look,
})

/**
 * Usual sizes in inches: length, width, height, standing the way they stand at home.
 * Mattresses and moving boxes come in standard sizes. The rest are typical ranges.
 * Sources and guesses are listed in docs/SIZES.md.
 */
export const catalog: Kind[] = [
  k('couch', 'couches', 'sofa, sofas, settee, 3 seater, three seater, three-seater', [[74, 33, 31], [84, 36, 34], [96, 40, 36]], ['Two people fit', 'Three people fit', 'Four people fit'], true, 'light', 150),
  k('loveseat', 'loveseats', 'love seat, 2 seater, two seater, two-seater, small couch, small sofa', [[52, 32, 31], [60, 36, 34], [68, 38, 36]], ['Snug for two', 'Two people fit', 'Two people and a dog'], true, 'light', 110, 'couch'),
  k('armchair', 'armchairs', 'recliner, recliners, comfy chair', [[28, 30, 32], [34, 35, 36], [38, 40, 40]], ['Slim', 'Regular', 'Big recliner'], false, 'light', 70),
  k('king mattress', 'king mattresses', 'king size mattress, king-size mattress', [[80, 76, 8], [80, 76, 11], [80, 76, 14]], ['Thin', 'Regular', 'Extra thick'], true, 'light', 110, 'mattress'),
  k('queen mattress', 'queen mattresses', 'mattress, mattresses, queen size mattress, queen-size mattress', [[80, 60, 8], [80, 60, 11], [80, 60, 14]], ['Thin', 'Regular', 'Extra thick'], true, 'light', 80, 'mattress'),
  k('full mattress', 'full mattresses', 'double mattress, full size mattress', [[75, 54, 8], [75, 54, 10], [75, 54, 13]], ['Thin', 'Regular', 'Extra thick'], true, 'light', 65, 'mattress'),
  k('twin mattress', 'twin mattresses', 'single mattress, twin size mattress', [[75, 38, 7], [75, 38, 9], [75, 38, 12]], ['Thin', 'Regular', 'Extra thick'], true, 'light', 45, 'mattress'),
  k('box spring', 'box springs', 'boxspring', [[80, 60, 5], [80, 60, 8], [80, 60, 9]], ['Low profile', 'Regular', 'Tall'], true, 'light', 60, 'mattress'),
  k('bed frame', 'bed frames', 'bedframe, headboard', [[62, 8, 10], [82, 12, 10], [84, 18, 14]], ['Metal, folds up', 'Wood, taken apart', 'Heavy wood, taken apart'], true, 'light', 80, 'planks'),
  k('fridge', 'fridges', 'refrigerator, refrigerators, freezer', [[28, 29, 61], [30, 32, 67], [36, 34, 70]], ['Shorter than you', 'About your height', 'Two doors side by side'], false, 'light', 200),
  k('mini fridge', 'mini fridges', 'mini-fridge, small fridge', [[17, 18, 20], [19, 20, 33], [22, 22, 34]], ['Cube', 'Waist high', 'Waist high and wide'], false, 'anything', 50, 'fridge'),
  k('washing machine', 'washing machines', 'washer, washers', [[24, 24, 34], [27, 29, 39], [27, 33, 43]], ['Compact', 'Regular', 'Extra large'], false, 'anything', 180, 'washer'),
  k('dryer', 'dryers', 'tumble dryer', [[24, 24, 34], [27, 29, 39], [27, 33, 43]], ['Compact', 'Regular', 'Extra large'], false, 'anything', 120, 'washer'),
  k('dresser', 'dressers', 'chest of drawers, drawers', [[36, 18, 34], [58, 19, 34], [72, 21, 36]], ['Three drawers', 'Six drawers', 'Nine drawers'], false, 'anything', 130),
  k('wardrobe', 'wardrobes', 'armoire, closet', [[31, 20, 70], [39, 23, 76], [59, 24, 79]], ['One door', 'Two doors', 'Three doors'], true, 'light', 150, 'wardrobe'),
  k('nightstand', 'nightstands', 'bedside table, bedside tables, end table, end tables, side table, side tables', [[16, 14, 20], [20, 17, 24], [26, 18, 28]], ['Tiny', 'One or two drawers', 'Wide'], false, 'anything', 35, 'dresser'),
  k('desk', 'desks', 'computer desk, writing desk', [[40, 20, 30], [48, 24, 30], [60, 30, 30]], ['Laptop only', 'Laptop and a screen', 'Two screens'], true, 'light', 80, 'table'),
  k('dining table', 'dining tables', 'kitchen table, table, tables', [[36, 30, 30], [60, 36, 30], [78, 40, 30]], ['Seats two', 'Seats four', 'Seats six or more'], true, 'light', 90, 'table'),
  k('coffee table', 'coffee tables', '', [[36, 20, 16], [46, 24, 18], [54, 30, 18]], ['Small', 'Regular', 'Large'], true, 'anything', 45, 'table'),
  k('dining chair', 'dining chairs', 'kitchen chair, kitchen chairs, chair, chairs', [[16, 18, 32], [18, 20, 35], [20, 23, 40]], ['Low back', 'Regular', 'Tall back'], true, 'light', 14, 'chair'),
  k('office chair', 'office chairs', 'desk chair, desk chairs, gaming chair', [[24, 24, 36], [26, 26, 42], [28, 28, 50]], ['No arms', 'Regular', 'Gaming chair'], false, 'nothing', 35, 'chair'),
  k('TV', 'TVs', 'tv, tvs, television, televisions, flat screen', [[38, 6, 24], [50, 7, 31], [66, 8, 40]], ['Up to 42 inches', 'About 55 inches', '75 inches'], false, 'nothing', 40, 'tv'),
  k('TV stand', 'TV stands', 'tv stand, tv stands, media console, tv unit', [[42, 15, 20], [58, 16, 22], [72, 18, 24]], ['Short', 'Regular', 'Long'], false, 'anything', 60, 'dresser'),
  k('bookshelf', 'bookshelves', 'bookcase, bookcases, shelf, shelves, shelving unit', [[24, 11, 48], [31, 12, 71], [40, 14, 80]], ['Waist high', 'About your height', 'Taller than you'], true, 'anything', 65, 'shelf'),
  k('filing cabinet', 'filing cabinets', 'file cabinet, file cabinets', [[15, 18, 24], [15, 25, 28], [15, 27, 52]], ['Under a desk', 'Two drawers', 'Four drawers'], false, 'anything', 60, 'dresser'),
  k('crib', 'cribs', 'cot, baby bed', [[40, 24, 38], [54, 30, 40], [56, 31, 46]], ['Mini', 'Regular', 'Converts to a bed'], true, 'light', 45, 'planks'),
  k('rug', 'rugs', 'carpet', [[60, 7, 7], [96, 9, 9], [108, 12, 12]], ['Small', 'Living room', 'Large and thick'], true, 'light', 35, 'rug'),
  k('floor lamp', 'floor lamps', 'lamp, lamps', [[10, 10, 50], [13, 13, 60], [18, 18, 66]], ['Slim', 'Regular', 'Wide shade'], false, 'nothing', 12, 'lamp'),
  k('table lamp', 'table lamps', 'desk lamp, desk lamps, bedside lamp, bedside lamps', [[9, 9, 16], [14, 14, 25], [18, 18, 32]], ['On a nightstand', 'Regular', 'Wide shade'], false, 'nothing', 6, 'lamp'),
  k('mirror', 'mirrors', '', [[24, 3, 36], [28, 4, 60], [36, 4, 70]], ['Wall mirror', 'Full length', 'Large full length'], false, 'nothing', 30, 'tv'),
  k('bike', 'bikes', 'bicycle, bicycles', [[60, 20, 38], [68, 24, 42], [72, 30, 44]], ['Kid’s or folding', 'Regular', 'Mountain bike'], false, 'nothing', 30, 'bike'),
  k('plant', 'plants', 'house plant, house plants', [[8, 8, 14], [14, 14, 30], [22, 22, 55]], ['On a shelf', 'Knee high', 'Taller than a chair'], false, 'nothing', 15, 'plant'),
  k('microwave', 'microwaves', '', [[17, 13, 10], [20, 16, 12], [24, 19, 14]], ['Small', 'Regular', 'Large'], false, 'light', 30, 'box'),
  k('suitcase', 'suitcases', 'luggage', [[14, 9, 22], [18, 11, 26], [21, 13, 31]], ['Carry-on', 'Medium', 'Large'], true, 'anything', 40, 'box'),
  k('bag', 'bags', 'garbage bag, garbage bags, trash bag, trash bags, duffel, duffel bag, duffel bags', [[18, 12, 12], [24, 15, 15], [30, 20, 18]], ['Backpack', 'Gym bag', 'Full trash bag'], true, 'light', 15, 'box'),
  k('small box', 'small boxes', 'book box, book boxes', [[16, 12, 12], [16, 12, 12], [17, 13, 13]], ['Standard', 'Standard', 'A little bigger'], true, 'anything', 35, 'box'),
  k('large box', 'large boxes', 'big box, big boxes', [[18, 18, 24], [18, 18, 24], [24, 18, 24]], ['Standard', 'Standard', 'Extra large'], true, 'anything', 45, 'box'),
  k('box', 'boxes', 'medium box, medium boxes, moving box, moving boxes, carton, cartons', [[16, 12, 12], [18, 18, 16], [18, 18, 24]], ['Fits books', 'About a microwave', 'Fits a duvet'], true, 'anything', 35, 'box'),
]

/** Mattresses give a little. Box springs don’t. */
export const bends = (id: string) => id.endsWith('mattress')

export const soft = (id: string) => bends(id) || id === 'box spring'

export const kind = (id: string) => {
  const found = catalog.find((c) => c.id === id)
  if (!found) throw new Error(`Unknown kind: ${id}`)
  return found
}

/** What to load when someone only says where they live. */
export const homes: { words: string[]; name: string; items: [string, number][] }[] = [
  { name: 'a studio', words: ['studio', 'dorm', 'one room', 'single room'], items: [['full mattress', 1], ['bed frame', 1], ['desk', 1], ['office chair', 1], ['dresser', 1], ['TV', 1], ['box', 12]] },
  { name: 'a one-bedroom', words: ['one bedroom', 'one-bedroom', '1 bedroom', '1-bedroom', '1br', '1 br'], items: [['couch', 1], ['queen mattress', 1], ['bed frame', 1], ['dresser', 1], ['nightstand', 2], ['dining table', 1], ['dining chair', 2], ['TV', 1], ['TV stand', 1], ['box', 20]] },
  { name: 'a two-bedroom', words: ['two bedroom', 'two-bedroom', '2 bedroom', '2-bedroom', '2br', '2 br'], items: [['couch', 1], ['armchair', 1], ['queen mattress', 1], ['twin mattress', 1], ['bed frame', 2], ['dresser', 2], ['nightstand', 2], ['desk', 1], ['dining table', 1], ['dining chair', 4], ['TV', 1], ['TV stand', 1], ['bookshelf', 1], ['box', 35]] },
]

/** For things the catalog doesn’t know: pick the nearest. */
export const likes: { name: string; size: Size; pounds: number }[] = [
  { name: 'A shoebox', size: [13, 8, 5], pounds: 5 },
  { name: 'A microwave', size: [20, 16, 12], pounds: 30 },
  { name: 'A washing machine', size: [27, 29, 39], pounds: 120 },
  { name: 'A couch', size: [84, 36, 34], pounds: 150 },
]

/** The handling rules for a kind, ready to spread into a piece. */
export const handling = (k: Kind) => ({ kind: k.id, tips: k.tips, bends: bends(k.id), soft: soft(k.id), top: k.top, pounds: k.pounds })
