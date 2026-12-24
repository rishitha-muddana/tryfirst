// Packs the built page into one HTML file that opens with a double click and works offline.
//   npm run build runs this. The result is dist/tryfirst.html.
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const SITE = 'https://rishitha-muddana.github.io/tryfirst/'
const TYPES = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }
const dist = join(process.cwd(), 'dist')
const inline = async (path) => `data:${TYPES[extname(path)]};base64,${(await readFile(path)).toString('base64')}`
/** String.replace with an async function. */
const swap = async (text, find, make) => {
  const parts = await Promise.all([...text.matchAll(find)].map(make))
  return text.replace(find, () => parts.shift())
}

let html = await readFile(join(dist, 'index.html'), 'utf8')
html = await swap(html, /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, async ([, file]) => {
  const css = await swap(await readFile(join(dist, file), 'utf8'), /url\(\.\/([^)]+)\)/g, async ([, font]) => `url(${await inline(join(dist, 'assets', font))})`)
  return `<style>${css}</style>`
})
html = await swap(html, /<link rel="icon"[^>]*href="\.\/([^"]+)"[^>]*>/g, async ([, file]) => `<link rel="icon" href="${await inline(join(dist, file))}">`)
let script = ''
html = await swap(html, /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, async ([, file]) => { script += await readFile(join(dist, file), 'utf8'); return '' })
// The film is too big to pack in, so it plays from the live page.
script = script.replaceAll('./film/', `${SITE}film/`).replaceAll('./tryfirst.html', `${SITE}tryfirst.html`).replaceAll('</script', '<\\/script')
html = html.replace('</body>', () => `<script type="module">${script}</script></body>`)
const left = html.match(/(?:src|href)="\.\/[^"]+"/g)
if (left) throw new Error(`These files weren’t packed in: ${left.join(', ')}`)
await writeFile(join(dist, 'tryfirst.html'), html)
console.log(`dist/tryfirst.html  ${(html.length / 1024).toFixed(0)} kB`)
