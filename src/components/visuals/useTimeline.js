import { useCallback, useEffect, useRef, useState } from 'react'

// A looping clock for one visual, in seconds. It restarts when the visual comes
// into view and stops when it leaves. seek(from, to) plays one part, then holds.
// Without motion (or before JavaScript runs) the clock sits at the end.
export function useTimeline(length) {
  const ref = useRef(null)
  const range = useRef([0, length, true])
  const [t, setT] = useState(length)
  const [visible, setVisible] = useState(false)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    if (range.current[2]) setT(0)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible) return undefined
    const [from, to, loop] = range.current
    const began = performance.now()
    setT(from)
    const timer = setInterval(() => {
      const passed = (performance.now() - began) / 1000
      if (loop) setT(from + (passed % (to - from)))
      else {
        setT(Math.min(to, from + passed))
        if (from + passed >= to) clearInterval(timer)
      }
    }, 60)
    return () => clearInterval(timer)
  }, [visible, run])

  const seek = useCallback((from, to) => {
    range.current = [from, to, false]
    setT(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? to : from)
    setRun((n) => n + 1)
  }, [])

  return { ref, t, seek }
}

// 0 to 1 between two moments, eased out.
export const ramp = (t, from, span) => {
  const n = Math.min(1, Math.max(0, (t - from) / span))
  return 1 - (1 - n) ** 3
}

// Counts up while the element is on screen. Used for lists that keep moving.
export function useTicks(ms) {
  const ref = useRef(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let timer
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer)
      if (entry.isIntersecting) timer = setInterval(() => setN((count) => count + 1), ms)
    }, { threshold: 0.2 })
    observer.observe(ref.current)
    return () => { clearInterval(timer); observer.disconnect() }
  }, [ms])
  return { ref, n }
}
