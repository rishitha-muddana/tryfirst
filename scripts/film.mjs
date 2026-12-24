// Renders the film from the same code that runs the page.
//   npm run film            the whole thing
//   npm run film -- 6.5 12  stills at those seconds, for review
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'esbuild'

const FPS = 60
const work = join(process.cwd(), 'film/out')
await mkdir(work, { recursive: true })
await build({ entryPoints: ['film/film.ts'], bundle: true, outfile: join(work, 'film.js'), loader: { '.woff2': 'dataurl', '.woff': 'empty' }, minify: true })
await writeFile(join(work, 'film.html'), '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="film.css"><style>body{margin:0}</style><body><script src="film.js"></script>')

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined })
async function open() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.on('pageerror', (e) => { console.error(e); process.exit(1) })
  await page.goto(`file://${join(work, 'film.html')}`)
  await page.evaluate(() => window.ready)
  return async (t) => Buffer.from(await page.evaluate((s) => window.seek(s), t), 'base64')
}
const start = (cmd, args) => {
  const p = spawn(cmd, args, { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((ok, fail) => p.on('close', (code) => (code ? fail(new Error(`${cmd} stopped with ${code}`)) : ok())))
  return { pipe: p.stdin, done }
}
const ffmpeg = (...args) => start('ffmpeg', ['-v', 'error', '-y', ...args])

const stills = process.argv.slice(2).map(Number)
if (stills.length) {
  const shoot = await open()
  for (const t of stills) await writeFile(join(work, `still-${t}.jpg`), await shoot(t))
} else {
  const { length } = JSON.parse(await readFile('film/timeline.json', 'utf8'))
  const total = length * FPS, parts = 2
  await Promise.all(Array.from({ length: parts }, async (_, k) => {
    const shoot = await open()
    const { pipe, done } = ffmpeg('-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', join(work, `part-${k}.mp4`))
    for (let f = (k * total) / parts; f < ((k + 1) * total) / parts; f++) if (!pipe.write(await shoot(f / FPS))) await new Promise((r) => pipe.once('drain', r))
    pipe.end()
    await done
  }))
  await writeFile(join(work, 'parts.txt'), Array.from({ length: parts }, (_, k) => `file part-${k}.mp4`).join('\n'))
  await start('python3', ['film/score.py', join(work, 'score.wav')]).done
  await mkdir('public/film', { recursive: true })
  await ffmpeg('-f', 'concat', '-i', join(work, 'parts.txt'), '-i', join(work, 'score.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', 'public/film/tryfirst.mp4').done
  const cover = await (await open())(5.6)
  await writeFile('public/film/poster.jpg', cover)
}
await browser.close()
