import { useEffect } from 'react'

// Runs draw(ctx, width, height, seconds) while the canvas is on screen.
// scale < 1 draws a small buffer for chunky dots. followScroll redraws stills on scroll.
// Visitors who prefer reduced motion always get a still.
export function useCanvasLoop(ref, draw, { scale = 1, fps = 30, followScroll = false } = {}) {
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let visible = false
    const still = () => motion.matches

    const paint = (now) => {
      const ratio = scale === 1 ? Math.min(window.devicePixelRatio || 1, 2) : scale
      const w = Math.round(canvas.clientWidth * ratio)
      const h = Math.round(canvas.clientHeight * ratio)
      if (!w || !h) return
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      const zoom = scale === 1 ? ratio : 1
      ctx.setTransform(zoom, 0, 0, zoom, 0, 0)
      draw(ctx, scale === 1 ? canvas.clientWidth : w, scale === 1 ? canvas.clientHeight : h, still() ? 4 : now / 1000)
    }
    const tick = (now) => {
      if (!visible || still()) return
      if (now - last > 1000 / fps - 2) {
        last = now
        paint(now)
      }
      frame = requestAnimationFrame(tick)
    }
    const start = () => {
      cancelAnimationFrame(frame)
      if (!visible) return
      if (still()) paint(0)
      else frame = requestAnimationFrame(tick)
    }
    const repaint = () => { if (visible && still()) paint(0) }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    observer.observe(canvas)
    motion.addEventListener('change', start)
    window.addEventListener('resize', repaint)
    if (followScroll) window.addEventListener('scroll', repaint, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', start)
      window.removeEventListener('resize', repaint)
      window.removeEventListener('scroll', repaint)
    }
  }, [ref, draw, scale, fps, followScroll])
}
