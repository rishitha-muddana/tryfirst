import { catalog, homes, kind, type Kind } from './catalog.ts'
import { many } from '../plural.ts'
import type { Piece, Size } from './types.ts'

/** One line of what someone is moving, as understood from their words. */
export interface Line {
  /** Unique within a request. Two lines never share one. */
  id: string
  kind: string
  name: string
  plural: string
  /** How many, at least and at most. Equal when they gave a plain number. */
  count: readonly [number, number]
  /** Small, usual and large. All the same when they gave measurements. */
  sizes: readonly [Size, Size, Size]
  /** 0 to 2 when their words or their answer picked a size. */
  picked?: 0 | 1 | 2
  measured?: boolean
  /** How it has to be handled, when that isn’t what’s usual for its kind. */
  rules?: Partial<Pick<Piece, 'tips' | 'top' | 'pounds'>>
  /** How to tell small, usual and large apart, when that isn’t what’s usual for its kind. */
  tell?: readonly [string, string, string]
}

export interface Request {
  lines: Line[]
  vehicle?: string
  /** Things mentioned that the catalog has no size for. */
  unknown: { name: string; count: readonly [number, number] }[]
  /** Set when the list was filled in from “my one-bedroom”. */
  home?: string
}

const NUMBERS: Record<string, readonly [number, number]> = {
  a: [1, 1], an: [1, 1], the: [1, 1], my: [1, 1], our: [1, 1], one: [1, 1], two: [2, 2], three: [3, 3], four: [4, 4], five: [5, 5], six: [6, 6], seven: [7, 7], eight: [8, 8], nine: [9, 9], ten: [10, 10],
  eleven: [11, 11], twelve: [12, 12], thirteen: [13, 13], fourteen: [14, 14], fifteen: [15, 15], sixteen: [16, 16], seventeen: [17, 17], eighteen: [18, 18], nineteen: [19, 19],
  twenty: [20, 20], thirty: [30, 30], forty: [40, 40], fifty: [50, 50], sixty: [60, 60], seventy: [70, 70], eighty: [80, 80], ninety: [90, 90], hundred: [100, 100], dozen: [12, 12],
  'a dozen': [12, 12], 'two dozen': [24, 24], 'half a dozen': [6, 6], 'a couple of': [2, 2], 'a couple': [2, 2], 'a pair of': [2, 2], 'a few': [3, 5], few: [3, 5], some: [4, 10], several: [5, 8], 'a bunch of': [8, 15], 'a lot of': [15, 30], 'lots of': [15, 30], many: [15, 30],
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const oneOf = (words: string[]) => [...words].sort((a, b) => b.length - a.length).map(escape).join('|')

const value = (word = '') => NUMBERS[word.toLowerCase()]?.[0] ?? (+word || 0)
const ONES = 'one|two|three|four|five|six|seven|eight|nine', TENS = 'twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety'
const UNDER = `\\d{1,2}|(?:eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|ten|${TENS}|${ONES})`
/** “Twenty-five” and “a hundred and ten” become 25 and 110, so they aren’t read as five and ten. */
const digits = (s: string) => s
  .replace(new RegExp(`\\b(${TENS})[ -](${ONES})\\b`, 'gi'), (_, a: string, b: string) => `${value(a) + value(b)}`)
  .replace(new RegExp(`\\b(a|\\d|${ONES}) hundred\\b(?:(?: and)? (${UNDER})\\b(?! (?:x|by)\\b))?`, 'gi'), (_, a: string, b?: string) => `${value(a) * 100 + value(b)}`)
  .replace(/\b(\d{1,3}),(\d{3})\b/g, '$1$2')

const ABOUT = 'about|around|roughly|maybe|probably|approximately|some|like|~'
const COUNT = `(?:(?<about>${ABOUT})\\s+)?(?<count>(?<!\\d)\\d{1,4}(?:\\s*(?:-|–|to|or)\\s*\\d{1,4})?|${oneOf(Object.keys(NUMBERS))})(?:\\s*[x×](?=\\s))?\\s+`
const FEEL = '(?<feel>tiny|small|little|compact|regular|medium|normal|big|large|huge|massive|giant)\\s+'
const FILL = '(?:(?:old|new|nice|heavy|wooden|wood|glass|leather|moving|cardboard|packed|full|flat|ikea|size|sized)\\s+)*'
const UNIT = '(?:inch(?:es)?|in|centimet(?:er|re)s?|cm|met(?:er|re)s?|m|feet|foot|ft|\'|")(?![a-wyz])'
const SIZE = `\\(?\\s*(?<l>\\d+(?:\\.\\d+)?)\\s*(?<u1>${UNIT})?\\s*(?:x|×|by)\\s*(?<w>\\d+(?:\\.\\d+)?)\\s*(?<u2>${UNIT})?\\s*(?:x|×|by)\\s*(?<h>\\d+(?:\\.\\d+)?)\\s*(?<unit>${UNIT})?\\s*\\)?`
/** How many inches one of these is. */
export const inches = (unit = 'in') => (/^c/i.test(unit) ? 1 / 2.54 : /^m/i.test(unit) ? 100 / 2.54 : /^(?:f|')/i.test(unit) ? 12 : 1)

/** The catalog’s kinds, by every word people use for them. */
export const words = new Map<string, Kind>()
for (const c of catalog) for (const w of c.words) if (!words.has(w.toLowerCase())) words.set(w.toLowerCase(), c)
// “Two king size mattresses” and “love seats”, even where the catalog only has one of them.
for (const [w, c] of [...words]) if (!words.has(many(w))) words.set(many(w), c)
const NAMES = oneOf([...words.keys()])
/** Here the first word is part of the name: a full mattress is a size of mattress, and a small fridge is a mini fridge. */
const WHOLE = 'full(?: size|-size)? mattress(?:es)?|small (?:fridge|couch|sofa)(?:e?s)?'
/** The few words between a thing and its size. Another thing in between means the size belongs to that one. */
const GAP = `(?:(?!\\b(?:${NAMES}|plus|and (?!it|they|each|is|are))\\b)[^,.;&+]){0,12}?`
const THING = new RegExp(`(?:${COUNT})?(?:(?=(?:${WHOLE})\\b)|(?:${FEEL})?${FILL})(?<thing>${NAMES})\\b(?:${GAP}${SIZE})?`, 'gi')
const BED = /(?:(?<count>\d{1,2}|a|an|my|our|the|one|two|three)\s+)?(?<size>king|queen|full|double|twin|single)?(?:[ -]size(?:d)?)?\s*beds?\b(?!\s*(?:frame|room|side))/gi

function howMany(about: string | undefined, count: string | undefined, plural: boolean): readonly [number, number] {
  if (!count) return plural ? [2, 4] : [1, 1]
  const range = count.match(/(\d+)\s*(?:-|–|to|or)\s*(\d+)/)
  if (range) return [Math.min(+range[1], +range[2]), Math.max(+range[1], +range[2])]
  const [lo, hi] = NUMBERS[count.toLowerCase()] ?? [+count, +count]
  // “About 20” covers a few either side.
  if (about && lo === hi && lo > 2) return [Math.floor(lo * 0.85), Math.ceil(hi * 1.15)]
  return [lo, hi]
}

const FEELS: Record<string, 0 | 1 | 2> = { tiny: 0, small: 0, little: 0, compact: 0, regular: 1, medium: 1, normal: 1, big: 2, large: 2, huge: 2, massive: 2, giant: 2 }

export function line(k: Kind, count: readonly [number, number], extra: Partial<Line> = {}): Line {
  return { id: k.id, kind: k.id, name: k.name, plural: k.plural, count, sizes: k.sizes, ...extra }
}

function vehicleIn(text: string): string | undefined {
  const feet = text.match(/\b(10|15|20)\s*(?:'|ft|feet|foot|-foot|-ft)[\s-]*(?:moving |rental |box |u-haul )*(?:truck|van)/i)
  if (feet) return `truck${feet[1]}`
  if (/\b(?:cargo |small |rental |moving |transit |sprinter )?van\b/i.test(text)) return 'van'
  if (/\bsmall (?:moving |rental |box )?truck\b/i.test(text)) return 'truck10'
  if (/\b(?:big|large) (?:moving |rental |box )?truck\b/i.test(text)) return 'truck20'
  if (/\b(?:moving|rental|box) truck\b|\btruck\b/i.test(text)) return 'truck15'
  return undefined
}

/** Turns “a couch, a queen bed and about 20 boxes” into lines with sizes. */
export function read(input: string): Request {
  let text = digits(` ${input.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')} `)
  const vehicle = vehicleIn(text)
  const lines: Line[] = []
  const order = new Map<Line, number>()
  /** Keeps the text the same length, so positions still tell us what was said first. */
  const blank = (s: string) => ','.padEnd(s.length)
  const add = (l: Line, where: number) => {
    const twin = lines.find((o) => o.kind === l.kind && String(o.sizes) === String(l.sizes) && o.picked === l.picked)
    if (twin) twin.count = [twin.count[0] + l.count[0], twin.count[1] + l.count[1]]
    else {
      const own = { ...l, id: lines.some((o) => o.id === l.id) ? `${l.id} ${lines.length}` : l.id }
      lines.push(own)
      order.set(own, where)
    }
  }

  // “Microwave-sized boxes” is about boxes, not microwaves.
  text = text.replace(/\b(shoe ?box|microwave|suitcase|washing machine|fridge)[- ]?(?:sized?|like)\b/gi, (_, w: string) => (/fridge|washing/i.test(w) ? 'huge' : /shoe/i.test(w) ? 'tiny' : 'medium'))

  // “A 55 inch TV” gives the screen size, which picks the small, usual or large one.
  text = text.replace(/\b(\d{2})(?:\s*-?\s*(?:inch(?:es)?|in|"))\s+(?=(?:flat ?screen|smart|led|oled|samsung|lg|sony|\s)*(?:tv|television))/gi, (_, n: string) => (+n <= 45 ? 'small ' : +n <= 65 ? 'medium ' : 'large '))

  text = text.replace(THING, (...m) => {
    const where = m[m.length - 3] as number
    const g = m[m.length - 1] as Record<string, string | undefined>
    if (/\b(?:no|without|except|minus)\s+$/i.test(text.slice(0, where))) return blank(m[0])
    const word = g.thing!.toLowerCase()
    const k = words.get(word)!
    const count = howMany(g.about ?? (g.count?.toLowerCase() === 'some' ? 'some' : undefined), g.count, word === k.plural.toLowerCase() || (word.endsWith('s') && !word.endsWith('ss')))
    if (g.l) {
      const sides = [[g.l, g.u1 ?? g.u2 ?? g.unit], [g.w!, g.u2 ?? g.unit ?? g.u1], [g.h!, g.unit ?? g.u2 ?? g.u1]] as const
      const size = sides.map(([n, unit]) => +(+n * inches(unit)).toFixed(1)) as unknown as Size
      if (size.every((n) => n > 0)) { add(line(k, count, { sizes: [size, size, size], measured: true }), where); return blank(m[0]) }
    }
    add(line(k, count, g.feel ? { picked: FEELS[g.feel.toLowerCase()] } : {}), where)
    return blank(m[0])
  })
  // A bed is a mattress and a frame that comes apart.
  text = text.replace(BED, (...m) => {
    const where = m[m.length - 3] as number
    const g = m[m.length - 1] as Record<string, string | undefined>
    const size = { double: 'full', single: 'twin' }[g.size?.toLowerCase() ?? ''] ?? g.size?.toLowerCase() ?? 'queen'
    const count = howMany(undefined, g.count, false)
    add(line(kind(`${size} mattress`), count), where)
    add(line(kind('bed frame'), count), where + 0.5)
    return blank(m[0])
  })

  lines.sort((a, b) => order.get(a)! - order.get(b)!)

  const unknown: Request['unknown'] = []
  const ASIDE = /\b(?:van|truck|trip|load|apartment|house|home|place|flat|room|bedroom|studio|dorm|way|lot|day|week|weekend|friend|car|city|street|minute|hour|question|idea|move|storage|unit|floor|few|bit|couple|stuff|things?|all|everything|it|best|chance|help|hand|time|problem)s?\b/i
  for (const part of text.split(/[,.;:!?\n]| and | plus | with /i)) {
    const found = part.match(new RegExp(`^\\s*(?:(?:i|we|i'm|we're|have|got|own|there's|there is|also|moving|bringing|taking|need to move|to move|then|maybe)\\s+)*(?:(${ABOUT})\\s+)?(\\d{1,3}|${oneOf(Object.keys(NUMBERS))})\\s+((?:[a-z][a-z'-]*\\s*){1,3})$`, 'i'))
    if (!found) continue
    const name = found[3].trim().toLowerCase()
    if (ASIDE.test(name) || name.length < 3) continue
    unknown.push({ name, count: howMany(found[1], found[2], false) })
  }

  if (!lines.length && !unknown.length) {
    const home = homes.find((h) => h.words.some((w) => new RegExp(`\\b${escape(w)}\\b`, 'i').test(input)))
    if (home) return { lines: home.items.map(([id, n]) => line(kind(id), n > 5 ? [Math.floor(n * 0.75), Math.ceil(n * 1.25)] : [n, n])), vehicle, unknown, home: home.name }
  }
  return { lines, vehicle, unknown }
}
