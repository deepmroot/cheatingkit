import { useMemo, useRef } from 'react'
import { ASH, dither, GREEN } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

const { sin } = Math

const fields = {
  // Drifting green weather, densest at the top right.
  field: (w, h, t) => (x, y, out) => {
    const [u, v] = [x / h, y / h]
    const wave = sin(u * 3.1 + t * 0.35 + sin(v * 4 - t * 0.2) * 1.3) * 0.5 + sin(v * 5.2 - u * 1.7 + t * 0.28) * 0.5
    out.tone = GREEN
    return (wave * 0.5 + 0.42) * (0.25 + (x / w) * 0.95)
  },
  // Fades down from the top of a docs page.
  haze: (w, h, t) => (x, y, out) => {
    const v = y / h
    out.tone = GREEN
    return (0.55 + sin(x * 0.03 + t * 0.4) * 0.16 + sin(x * 0.011 - t * 0.3) * 0.2) * (1 - v) ** 2
  },
  // Grey grain for the research heading.
  grain: (w, h, t) => (x, y, out) => {
    out.tone = ASH
    return (sin(x * 0.045 + t * 0.3) * 0.2 + sin(y * 0.09 + x * 0.02 - t * 0.2) * 0.2 + 0.4) * (0.2 + (x / w) * 0.9) * (1 - (y / h) * 0.5)
  },
}

export function DitherField({ scene }) {
  const ref = useRef(null)
  const draw = useMemo(() => (ctx, w, h, t) => dither(ctx, w, h, fields[scene](w, h, t), null), [scene])
  useCanvasLoop(ref, draw, { scale: 1 / 3, fps: 15 })
  return <canvas ref={ref} className={`dither-field dither-${scene}`} aria-hidden="true" />
}
