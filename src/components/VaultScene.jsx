import { useRef } from 'react'
import { ASH, dither, GREEN, hash, PAPER, STEEL } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

// A vault door with light leaking round the edge: the main landing's picture.
const { abs, atan2, cos, floor, hypot, max, PI, sin, exp } = Math

function draw(ctx, w, h, t) {
  const tall = h > w
  const cx = w / 2
  const cy = h * (tall ? 0.3 : 0.42)
  const R = tall ? Math.min(w * 0.32, h * 0.145) : h * 0.31
  const turn = sin(t * 0.22) * 1.1
  const pulse = 0.9 + sin(t * 1.3) * 0.1
  dither(ctx, w, h, (x, y, out) => {
    const dx = (x - cx) / R
    const dy = (y - cy) / R
    const r = hypot(dx, dy)
    const a = atan2(dy, dx)
    const sun = cos(a + 2.2)
    if (r > 1.32) {
      // Wall of records around the door, lit by the leak.
      const spill = exp(-(r - 1.32) * 1.7) * 0.62 * pulse
      const [gx, gy] = [floor(x / 7), floor(y / 5)]
      const cell = hash(gx, gy)
      const edge = x % 7 === 0 || y % 5 === 0
      if (!edge && cell > 0.82) {
        out.tone = cell > 0.93 ? GREEN : ASH
        return 0.25 + (0.5 + 0.5 * sin(t * (0.5 + cell) + cell * 80)) * 0.6
      }
      out.tone = spill > 0.06 ? GREEN : STEEL
      return edge ? spill * 0.3 : spill + 0.06
    }
    if (r > 1.12) {
      // Frame.
      const bevel = (r - 1.22) * 10
      out.tone = PAPER
      return 0.22 + sun * -bevel * 0.45 + (abs(bevel) < 0.75 ? 0.1 : 0)
    }
    if (r > 1.03) {
      out.tone = GREEN
      return pulse
    }
    out.tone = PAPER
    if (r > 0.94) return 0.35 + sun * 0.5
    if (r > 0.7) {
      // Locking bolts ride round as the wheel turns.
      const slot = PI / 8
      const near = a - turn * 0.35 - Math.round((a - turn * 0.35) / slot) * slot
      const b = hypot(near * 0.82, r - 0.82) / 0.072
      if (b < 1) return 0.5 + cos(atan2(r - 0.82, near * 0.82) + 1) * b * 0.5
      return b < 1.35 ? 0 : 0.2 + sun * 0.12
    }
    if (r > 0.66) return 0.3 - sun * 0.5
    // Wheel.
    if (r > 0.43 && r < 0.53) return 0.55 + sun * ((r - 0.48) * 9)
    if (r < 0.16) {
      out.tone = GREEN
      return 0.75 + sun * r * 2
    }
    const arm = PI / 2.5
    const off = a - turn - Math.round((a - turn) / arm) * arm
    if (r < 0.6 && abs(off * r) < 0.035) return 0.85
    if (r < 0.6 && abs(off * r) < 0.055) return 0
    // Brushed plate.
    return max(0.04, 0.2 + cos(a * 2 - 0.9) * 0.17)
  })
}

export default function VaultScene() {
  const ref = useRef(null)
  useCanvasLoop(ref, draw, { scale: 1 / 4, fps: 20 })
  return <canvas ref={ref} aria-hidden="true" />
}
