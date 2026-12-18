import { useRef } from 'react'
import { ASH, dither, GREEN, hash, STEEL } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

// A corridor of stored records with a lit doorway at the far end, drawn at
// third resolution and ordered-dithered into the site palette.
function draw(ctx, w, h, t) {
  const cx = w / 2
  const tall = h > w
  const cy = h * (tall ? 0.34 : 0.43)
  const a = Math.max(w * 0.5, h * 0.42)
  const b = tall ? w * 0.75 : h * 0.5
  dither(ctx, w, h, (x, y, out) => {
    const dx = (x - cx) / a
    const dy = (y - cy) / b
    const ax = Math.abs(dx)
    const ay = Math.abs(dy)
    const reach = Math.max(ax, ay, 0.001)
    let light = 0
    let color = STEEL
    if (reach < 0.24) {
      // The lit doorway at the end.
      const glow = 1 - Math.hypot(dx, dy) / 0.36
      light = 0.28 + glow * 0.8
      color = GREEN
    } else if (ax > ay) {
      // Racks of records on both walls.
      const depth = 1 / ax
      const u = depth * 7 + (dx > 0 ? 40 : 0)
      const v = (dy / ax) * 11
      const rack = Math.floor(u / 2)
      const seam = u / 2 - rack
      const cell = hash(Math.floor(u * 5), Math.floor(v * 2) + rack * 17)
      light = 0.1 + (1 - ax) * 0.35
      if (seam < 0.09) {
        light = 0.85 - ax * 0.35
        color = ASH
      } else if (v - Math.floor(v) < 0.1) {
        light = 0.05
      } else if (cell > 0.86) {
        const pulse = 0.5 + 0.5 * Math.sin(t * (0.6 + cell) + cell * 90)
        color = cell > 0.93 ? GREEN : ASH
        light = 0.35 + pulse * 0.6
      }
    } else {
      // Floor and ceiling pick up the glow.
      const spill = Math.max(0, 1 - ax / ay) * Math.max(0, 1 - (ay - 0.24) * 1.6)
      light = 0.04 + spill * (dy > 0 ? 0.5 : 0.3)
      color = spill > 0.08 ? GREEN : STEEL
    }
    out.tone = color
    return light
  })
}

export default function HeroScene() {
  const ref = useRef(null)
  useCanvasLoop(ref, draw, { scale: 1 / 3 })
  return (
    <>
      <canvas ref={ref} aria-hidden="true" />
      <svg className="hero-brackets" viewBox="0 0 600 400" fill="currentColor" aria-hidden="true">
        <path d="M0 0h130v46H50v308h80v46H0zM600 0H470v46h80v308h-80v46h130z" />
      </svg>
    </>
  )
}
