import { useCallback, useEffect, useRef, useState } from 'react'
import type { Ask, Jobs, Kind, Reply } from './worker.ts'
// Kept inside the page, so the one-file download can start it without a server.
import TestWorker from './worker.ts?worker&inline'

export interface Progress<K extends Kind> { plan?: Jobs[K]['plan']; verdict?: Jobs[K]['verdict']; done: number; tried: number; running: boolean }

/** Runs one test at a time. Asking again drops whatever was still running. */
export function useTest<K extends Kind>(kind: K) {
  const [state, set] = useState<Progress<K>>({ done: 0, tried: 0, running: false })
  const worker = useRef<Worker | null>(null)
  const id = useRef(0)
  const clear = useCallback(() => { worker.current?.terminate(); worker.current = null; id.current++; set({ done: 0, tried: 0, running: false }) }, [])
  const run = useCallback((ask: Jobs[K]['ask']) => {
    worker.current?.terminate()
    const w = (worker.current = new TestWorker())
    const mine = ++id.current
    set({ done: 0, tried: 0, running: true })
    w.onmessage = ({ data }: MessageEvent<Reply<K>>) => {
      if (data.id !== mine) return
      if ('plan' in data) set((s) => ({ ...s, plan: data.plan, tried: data.plan.tried }))
      else if ('done' in data) set((s) => ({ ...s, done: data.done, tried: data.tried }))
      else set((s) => ({ ...s, plan: data.verdict.plan, tried: data.verdict.tried, verdict: data.verdict, running: false }))
    }
    w.postMessage({ id: mine, kind, ...ask } as unknown as Ask)
  }, [kind])
  useEffect(() => () => worker.current?.terminate(), [])
  return { ...state, run, clear }
}
