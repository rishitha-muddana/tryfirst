import { useEffect, useRef, useState } from 'react'
import { drawBlanket } from '../draw/iso.ts'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export interface Show {
  /** Changes whenever there is something new to play. */
  key: unknown
  /** What the slider runs from and to. */
  from: number
  to: number
  /** How long it plays for, in seconds. */
  lasts: number
  /** Where it rests for people who prefer less motion. */
  rest: number
  label: string
  slider: string
  play: string
  /** The big and small words beside the slider. */
  words: (at: number) => [string, string]
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number, at: number) => void
}

/** The pretend version on its blanket. It plays once, then hands over to the slider. */
export function Stage({ show }: { show: Show }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { key, from, to, lasts } = show
  const [at, setAt] = useState(from)
  const [playing, setPlaying] = useState(false)

  useEffect(() => { setAt(still() ? show.rest : from); setPlaying(!still() && to > from) }, [key])

  useEffect(() => {
    if (!playing || to <= from) return
    let last = performance.now(), frame = 0
    const tick = (now: number) => {
      const step = ((now - last) / 1000 / lasts) * (to - from)
      last = now
      setAt((n) => { const next = Math.min(to, n + step); if (next === to) setPlaying(false); return next })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, from, to, lasts])

  const paint = useRef(() => {})
  paint.current = () => {
    const el = canvas.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    if (!width) return
    const dpr = Math.min(2, devicePixelRatio)
    if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) { el.width = Math.round(width * dpr); el.height = Math.round(height * dpr) }
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawBlanket(ctx, width, height, 30)
    show.paint(ctx, width, height - (to > from ? 84 : 0), Math.min(to, Math.max(from, at)))
  }
  useEffect(() => paint.current())
  useEffect(() => {
    const watch = new ResizeObserver(() => paint.current())
    watch.observe(canvas.current!)
    void Promise.all(['20px "Permanent Marker"', '600 14px "Atkinson Hyperlegible Next Variable"'].map((f) => document.fonts.load(f))).then(() => paint.current())
    return () => watch.disconnect()
  }, [])

  const [big, small] = show.words(at)
  return (
    <div className="stage">
      <canvas ref={canvas} role="img" aria-label={show.label} />
      {to > from && (
        <div className="steps">
          <button type="button" onClick={() => { if (at >= to) setAt(from); setPlaying(!playing) }}>{playing ? 'Pause' : at >= to ? 'Play again' : show.play}</button>
          <input type="range" min={from} max={to} step={1} value={Math.ceil(at)} aria-label={show.slider} aria-valuetext={`${big}. ${small}`} onChange={(e) => { setPlaying(false); setAt(+e.target.value) }} />
          <span>{big}<b>{small}</b></span>
        </div>
      )}
    </div>
  )
}
