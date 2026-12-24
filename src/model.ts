/**
 * Asks a language model, through any service that speaks the OpenAI chat format.
 * That includes hosted ones and a free local one such as Ollama. See .env.example.
 */
export async function chat(prompt: string, env: Record<string, string | undefined> = process.env): Promise<string> {
  const base = env.MODEL_URL?.replace(/\/$/, '')
  if (!base || !env.MODEL_NAME) throw new Error('Set MODEL_URL and MODEL_NAME first. .env.example shows how.')
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(env.MODEL_KEY && { authorization: `Bearer ${env.MODEL_KEY}` }) },
    body: JSON.stringify({ model: env.MODEL_NAME, messages: [{ role: 'user', content: prompt }] }),
    signal: AbortSignal.timeout(120_000),
  })
  if (!res.ok) throw new Error(`The model service answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const text = ((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content
  if (!text) throw new Error('The model sent back nothing.')
  return text
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** Finds the number of trips in a reply. Null when it doesn’t give one. */
export function tripsIn(reply: string): number | null {
  const marked = [...reply.matchAll(/TRIPS\s*[:=]\s*\**\s*(\d{1,2})/gi)].at(-1)
  if (marked) return +marked[1]
  const said = [...reply.matchAll(new RegExp(`\\b(\\d{1,2}|${WORDS.join('|')}|single)\\s+(?:\\w+\\s+)?(?:trips?|loads?)\\b`, 'gi'))].at(-1)
  if (!said) return null
  const w = said[1].toLowerCase()
  return w === 'single' ? 1 : WORDS.includes(w) ? WORDS.indexOf(w) : +w
}

/** Finds a yes or no in a reply. Null when it doesn’t give one. */
export function yesIn(reply: string): 'yes' | 'no' | null {
  const said = [...reply.matchAll(/ANSWER\s*[:=]\s*\**\s*(yes|no)\b/gi)].at(-1) ?? reply.match(/^\W*(yes|no)\b/i)
  return said ? (said[1].toLowerCase() as 'yes' | 'no') : null
}
