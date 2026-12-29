import { many } from '../plural.ts'
import { dishes, stops, type Dish, type Stop } from './catalog.ts'
import type { Sketch, Task } from './judge.ts'

export type About = 'dinner' | 'errands'
export interface Request {
  about: About
  sketch: Sketch
  /** Things mentioned that it has no timings for. */
  unknown: string[]
  /** What it filled in because the words didn’t say. */
  guessed: ('start' | 'by')[]
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const finder = <T extends { words: string[] }>(list: T[]) => {
  const by = new Map(list.flatMap((d) => d.words.map((w) => [w.toLowerCase(), d] as const)))
  for (const [w, d] of [...by]) if (!by.has(many(w))) by.set(many(w), d)
  return { by, find: new RegExp(`\\b(?:${[...by.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})\\b`, 'gi') }
}
const DISHES = finder(dishes), STOPS = finder(stops)
const TIME = '(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.)?(?!\\s*(?:min|hour|hr|dish|thing|stop|people|\\d|:|%))'
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, both: 2, double: 2, three: 3, four: 4, five: 5, six: 6 }

/** “4” means four in the afternoon for dinner, and “9” means nine in the morning for errands. */
function minutes(h: string, m: string | undefined, half: string | undefined, about: About): number {
  let hour = +h % 12
  const pm = half ? half.toLowerCase().startsWith('p') : +h === 12 || (about === 'dinner' ? true : +h < 7)
  if (pm) hour += 12
  return hour * 60 + +(m ?? 0)
}

export const dishTasks = (d: Dish, id = d.id): Task[] =>
  d.stages.map((s, i) => ({ id: `${id} ${i + 1}`, name: s.name, part: id, minutes: s.minutes, uses: s.uses, after: i ? [`${id} ${i}`] : [] }))
export const stopTask = (s: Stop, extra: Partial<Task> = {}): Task =>
  ({ id: s.id, name: s.id[0].toUpperCase() + s.id.slice(1), part: s.id, place: s.id, minutes: s.minutes, uses: ['you'], after: [], opens: s.opens, closes: s.closes, ...extra })

/** Things nobody has timings for get one of these. */
export const LIKE: Record<About, { name: string; tasks: (id: string) => Task[] }[]> = {
  dinner: [
    { name: 'Bakes in the oven', tasks: (id) => dishTasks({ id, words: [], stages: [{ name: `Prep the ${id}`, minutes: [10, 20], uses: ['you'] }, { name: `Bake the ${id}`, minutes: [30, 50], uses: ['oven'] }] }) },
    { name: 'Cooks on the stove', tasks: (id) => dishTasks({ id, words: [], stages: [{ name: `Prep the ${id}`, minutes: [10, 20], uses: ['you'] }, { name: `Cook the ${id}`, minutes: [20, 40], uses: ['burner'] }] }) },
    { name: 'No cooking', tasks: (id) => dishTasks({ id, words: [], stages: [{ name: `Make the ${id}`, minutes: [10, 20], uses: ['you'] }] }) },
  ],
  errands: [
    { name: 'A quick stop', tasks: (id) => [stopTask({ id, words: [], minutes: [5, 10] })] },
    { name: 'About 20 minutes', tasks: (id) => [stopTask({ id, words: [], minutes: [15, 25] })] },
    { name: 'An hour or so', tasks: (id) => [stopTask({ id, words: [], minutes: [45, 70] })] },
  ],
}

/** Turns “roast chicken, mash and a pie, one oven, ready by 7” into steps. Undefined when it’s about neither food nor stops. */
export function read(input: string): Request | undefined {
  let text = ` ${input.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/\b(?:12 )?noon\b/gi, '12:00 pm')
    .replace(/\bhalf an hour\b/gi, '30 minutes')
    .replace(/\b(an?|one|two|three|four|five|six|\d+) (hours?|hrs?)(?: and a half| and (\d+) (?:minutes?|mins?))\b/gi, (_, n: string, unit: string, m?: string) => `${(NUMBER[n.toLowerCase()] ?? +n) + (m ? +m / 60 : 0.5)} ${unit}`)} `
  const places = [...text.matchAll(STOPS.find)].length
  // In “pick up a cake”, the cake isn’t something to bake.
  const food = [...text.replace(STOPS.find, ' ').matchAll(DISHES.find)].length
  const cooking = food + (/\b(?:cook|cooking|oven|dinner|stove|serve|bake|thanksgiving)\b/i.test(text) ? 1 : 0)
  const running = places + (/\b(?:errands?|stops?|drive|open|closes?|home by)\b/i.test(text) ? 1 : 0)
  if (!food && !places) return undefined
  const about: About = cooking >= running ? 'dinner' : 'errands'
  const at = (m: RegExpMatchArray | null) => (m ? minutes(m[1], m[2], m[3], about) : undefined)
  const cut = (re: RegExp) => { const m = text.match(re); if (m) text = text.replace(m[0], ' , '); return m }

  const tasks: Task[] = []
  // Times that belong to one stop come out first, so “kids at 3:15” isn’t taken for the start.
  const own = new Map<string, Partial<Task>>(), vague = new Set<string>()
  if (about === 'errands') {
    const names = [...STOPS.by.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')
    text = text.replace(new RegExp(`\\b(${names})\\b(?:,? (?:which |that )?|\\s*\\()(closes?|shuts|closing|opens|at)(?: at| by)?\\s+${TIME}\\)?`, 'gi'), (whole, w: string, verb: string, h: string, m: string, half: string) => {
      const s = STOPS.by.get(w.toLowerCase())!
      // Nothing closes at 9 in the morning.
      const t = minutes(h, m, half ?? (/^(?:cl|sh)/i.test(verb) ? 'pm' : undefined), about)
      if (!half) vague.add(s.id)
      own.set(s.id, { ...own.get(s.id), ...(/^(?:cl|sh)/i.test(verb) ? { closes: t } : /^open/i.test(verb) ? { opens: t } : { fixed: t, opens: undefined, closes: undefined }) })
      return `${whole.slice(0, w.length)} `
    })
  }
  // “Dinner for 6” is about people. “Ready for 6” and “dinner for 6:30” are about time.
  const by = at(cut(new RegExp(`\\b(?:(?:be |get |back )?(?:ready|done|home|finished|back|served?|on the table|finish|eat|eating)?\\s*(?:by|before)|(?:ready|done|home|back|on the table)\\s+for|for(?=\\s+\\d{1,2}(?::|\\s*[ap]\\.?m))|(?:dinner|supper|lunch|we eat|eat|guests (?:come|arrive)|everyone (?:comes|arrives)|ready|serve(?:d)?)(?: is)? at)\\s+${TIME}`, 'i')))
  const starts = cut(new RegExp(`\\b(?:start(?:ing|ed|s)?(?: cooking| at home| out)?(?: at| from)?|leav(?:e|ing)(?: home| the house)?(?: at)?|it's(?: now)?|from|now it's|beginning at)\\s+${TIME}`, 'i'))
  let start = at(starts)
  // “Start at 9, ready by 3” begins in the morning.
  if (start !== undefined && by !== undefined && !starts![3] && by >= 720 && start > by && start - 720 < by) start -= 720
  const within = text.match(/\b(?:in|within|have|only|got)\s+(?:about\s+)?(\d+(?:\.\d+)?|an?|one|two|three|four|five|six)\s*(?:and a half\s*)?(hours?|hrs?|minutes?|mins?)\b/i)
  const length = within && ((NUMBER[within[1].toLowerCase()] ?? +within[1]) + (/and a half/i.test(within[0]) ? 0.5 : 0)) * (/^h/i.test(within[2]) ? 60 : 1)

  const apart = text.match(/(\d{1,2})(?:\s*(?:-|–|to)\s*(\d{1,2}))?\s*(?:min|mins|minutes)\s*(?:apart|between|away|drive|from each other)/i)
  const count = (re: RegExp) => { const m = text.match(re); return m ? (NUMBER[m[1].toLowerCase()] ?? +m[1]) : undefined }
  const ovens = count(/\b(\d|one|two|both|double|three)\s*(?:ovens?|oven racks|racks)\b/i)
  const burners = count(/\b(\d|one|two|three|four|five|six)\s*burners?\b/i)
  const hands = count(/\b(two|three|four|\d) of us\b/i) ?? (/\b(?:helper|helping|with my|help from)\b/i.test(text) ? 2 : undefined)

  const known = about === 'dinner' ? DISHES : STOPS, met = new Set<string>()
  const said = about === 'dinner' ? [...text.matchAll(DISHES.find)].map(([w]) => w.toLowerCase()) : []
  text = text.replace(known.find, (w, where: number) => {
    const word = w.toLowerCase(), { id } = known.by.get(word)!
    if (about === 'errands') {
      if (!met.has(id)) tasks.push(stopTask(STOPS.by.get(word)!, own.get(id)))
      met.add(id)
      return '\u0001'
    }
    // Dishes keep the name they were given, so a pumpkin pie doesn’t turn into an apple one, and with both there are two pies.
    const dish = DISHES.by.get(word)!, kind = dish.kinds?.includes(word), named = dish.kinds?.some((k) => said.includes(k))
    if (met.has(kind ? word : id) || (named && !kind)) return '\u0001'
    met.add(kind ? word : id)
    const several = /^(?:pie|pizza)s$/.test(word) && text.slice(0, where).match(/\b(two|three|four|five|six|[2-6])(?: [a-z]+)? $/i)?.[1]
    if (several) for (let n = 1; n <= (NUMBER[several.toLowerCase()] ?? +several); n++) tasks.push(...dishTasks(dish, `${word.slice(0, -1)} ${n}`))
    else tasks.push(...dishTasks(dish, word))
    return '\u0001'
  })
  // “Jollof rice” is rice. The word in front isn’t a dish of its own.
  text = text.replace(/(?:[a-z'-]+ ){0,2}\u0001(?: [a-z]+(?= ?[,.;]))?/gi, ',')

  const ASIDE = /\b(?:the|an?|i|we|it|is|can|will|need|have|got|make|making|cook|cooking|oven|ovens|burners?|racks?|stove|dinner|lunch|thanksgiving|ready|done|time|all|everything|home|stops?|errands?|start|minutes?|mins?|hours?|apart|between|today|tomorrow|afternoon|morning|possible|guests?|people|friends?|kids?|help|us|me|there|this|that|before|after|by|at|then|do|go|get|run|running|about)\b/i
  const unknown = text.split(/[,.;:!?\n]| and | plus | with | then /i).map((p) => p.trim().replace(/^(?:a|an|the|some|my|to the|to|also)\s+/i, '').toLowerCase())
    .filter((p) => /^[a-z][a-z' -]{2,28}$/.test(p) && p.split(' ').length <= 3 && !ASIDE.test(p))

  const from = start ?? (by !== undefined ? by - (length || (about === 'dinner' ? 180 : 240)) : about === 'dinner' ? 16 * 60 : 13 * 60)
  const until = by === undefined ? (length ? from + length : undefined) : by > from ? by : by + 720 > from && by < 720 && about === 'errands' ? by + 720 : by + 1440
  const guessed: Request['guessed'] = []
  if (start === undefined && !(length && by !== undefined)) guessed.push('start')
  if (until === undefined) guessed.push('by')
  // An appointment is after you leave, so “leave at 5, haircut at 7” is at 7 in the evening.
  const later = (t: Task) => (vague.has(t.id) && t.fixed !== undefined && t.fixed < from && t.fixed + 720 >= from ? { ...t, fixed: t.fixed + 720 } : t)
  return {
    about, unknown: [...new Set(unknown)], guessed,
    sketch: about === 'dinner'
      ? { start: from, by: until, room: { oven: ovens ?? 1, burner: burners ?? 4, you: hands ?? 1 }, limits: ['oven', 'burner', 'you'], tasks, between: [0, 0], fresh: true }
      : { start: from, by: until, room: { you: 1 }, limits: [], from: 'home', to: 'home', between: apart ? [+apart[1], +(apart[2] ?? apart[1])] : [8, 16], tasks: tasks.map(later) },
  }
}
