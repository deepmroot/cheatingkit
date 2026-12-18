import { useMemo, useRef } from 'react'
import { ASH, dither, GREEN, INK } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

// Small 3D objects, ray-marched and dithered. Each shape returns a distance
// and sets `green` when the nearest part is the accent.
let green = false
const { abs, hypot, max, min, sin, cos, sqrt } = Math
// These run millions of times a second, so no arrays and no Math.hypot.
const box = (x, y, z, a, b, c) => {
  const p = abs(x) - a
  const q = abs(y) - b
  const r = abs(z) - c
  if (p <= 0 && q <= 0 && r <= 0) return p > q ? (p > r ? p : r) : q > r ? q : r
  const i = p > 0 ? p : 0
  const j = q > 0 ? q : 0
  const k = r > 0 ? r : 0
  return sqrt(i * i + j * j + k * k)
}
const ball = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r
const ring = (x, y, z, R, r) => {
  const q = sqrt(x * x + z * z) - R
  return sqrt(q * q + y * y) - r
}
const disc = (x, y, z, r, h) => {
  const p = sqrt(x * x + z * z) - r
  const q = abs(y) - h
  if (p <= 0 || q <= 0) return p > q ? p : q
  return sqrt(p * p + q * q)
}
const rod = (x, y, z, ax, ay, bx, by, r) => {
  const [dx, dy] = [bx - ax, by - ay]
  const k = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return hypot(x - ax - dx * k, y - ay - dy * k, z) - r
}
const pick = (plain, accent) => { green = accent < plain; return min(plain, accent) }

const shapes = {
  lock: (x, y, z) => pick(
    min(box(x, y + 0.38, z, 0.78, 0.58, 0.36), hypot(hypot(x, max(abs(y - 0.3) - 0.25, 0)) - 0.46, z) - 0.13),
    min(ball(x, y + 0.3, abs(z) - 0.36, 0.17), box(x, y + 0.5, abs(z) - 0.36, 0.06, 0.2, 0.06)),
  ),
  cubes: (x, y, z, t) => {
    const gap = 0.5 + 0.14 * sin(t * 1.2)
    return pick(box(abs(x) - gap, abs(y) - gap, abs(z) - gap, 0.31, 0.31, 0.31), ball(x, y, z, 0.34))
  },
  model: (x, y, z) => pick(max(abs(ball(x, y, z, 1.12)) - 0.07, -box(x - 0.8, y - 0.8, z + 0.8, 0.8, 0.8, 0.8)), ball(x, y, z, 0.56)),
  network: (x, y, z) => pick(
    min(ball(x + 0.95, y + 0.55, z, 0.34), ball(x - 0.95, y + 0.55, z, 0.34), rod(x, y, z, -0.95, -0.55, 0.95, -0.55, 0.09), rod(x, y, z, -0.95, -0.55, 0, 0.8, 0.09), rod(x, y, z, 0.95, -0.55, 0, 0.8, 0.09)),
    ball(x, y - 0.8, z, 0.46),
  ),
  stack: (x, y, z) => pick(disc(x, abs(y) - 0.68, z, 0.95, 0.2), disc(x, y, z, 0.95, 0.2)),
  links: (x, y, z) => pick(ring(x + 0.48, y, z, 0.72, 0.19), ring(x - 0.48, z, y, 0.72, 0.19)),
  orbit: (x, y, z) => pick(ball(x, y, z, 0.66), ring(x, y + x * 0.3, z, 1.15, 0.1) * 0.9),
  gate: (x, y, z, t) => pick(max(box(x, y, z, 1.05, 1.05, 0.2), -box(x, y, z, 0.74, 0.74, 1)), ball(x, y, z - sin(t) * 1.05, 0.36)),
  terminal: (x, y, z) => pick(
    min(max(box(x, y, z, 1.2, 0.85, 0.16), -box(x, y + 0.08, abs(z) - 0.16, 1.06, 0.64, 0.07)), rod(x, y, abs(z) - 0.13, -0.8, 0.3, -0.5, 0.05, 0.07), rod(x, y, abs(z) - 0.13, -0.5, 0.05, -0.8, -0.2, 0.07)),
    box(x - 0.05, y + 0.2, abs(z) - 0.13, 0.32, 0.07, 0.06),
  ),
  slabs: (x, y, z) => pick(box(x, abs(y) - 0.62, z, 0.9, 0.16, 0.9), box(x, y, z, 0.9, 0.16, 0.9)),
  gyro: (x, y, z) => pick(min(ring(x, y, z, 1.1, 0.1), ring(x, z, y, 1.1, 0.1), ring(y, x, z, 1.1, 0.1)), ball(x, y, z, 0.45)),
  split: (x, y, z) => { green = false; return max(ball(x, y, z, 1.2), -box(x, y, z, 0.12, 2, 2)) },
  bars: (x, y, z) => {
    green = false
    const i = max(-2, min(2, Math.round(x / 0.5)))
    const tall = [0.4, 0.9, 0.6, 1.1, 0.75][i + 2]
    return box(x - i * 0.5, y + 1.1 - tall, z, 0.17, tall, 0.3) * 0.8
  },
  lens: (x, y, z) => { green = false; return min(hypot(hypot(x + 0.25, y - 0.25) - 0.75, z) - 0.17, rod(x, y, z, 0.32, -0.32, 1.1, -1.1, 0.18)) },
  steps: (x, y, z) => { green = false; return min(box(x + 0.4, y - 0.45, z - 0.25, 0.7, 0.34, 0.2), box(x - 0.4, y + 0.45, z + 0.25, 0.7, 0.34, 0.2)) },
}

const FACING = new Set(['lock', 'terminal', 'gate', 'bars', 'lens', 'steps', 'network'])

const swing = (t) => -0.55 + sin(t * 0.5) * 0.45

// look: 'green' is shaded only in green, 'ink' is black for the grey band.
// None of them draw anything behind the object.
function render(ctx, w, h, t, shape, yaw, look, pitch = 0.42) {
  const ink = look === 'ink'
  const [sy, cy, sp, cp] = [sin(yaw), cos(yaw), sin(pitch), cos(pitch)]
  const unit = min(w, h) / 3.3
  const at = (u, v, d) => {
    const y = v * cp - d * sp
    const z = v * sp + d * cp
    return shape(u * cy + z * sy, y, z * cy - u * sy, t)
  }
  dither(ctx, w, h, (px, py, out) => {
    const u = (px + 0.5 - w / 2) / unit
    const v = (h / 2 - py - 0.5) / unit
    const r = u * u + v * v
    if (r > 3.6) return 0
    let d = 2
    let hit = false
    for (let i = 0; i < 34 && d > -2; i++) {
      const gap = at(u, v, d)
      if (gap < 0.015) { hit = true; break }
      d -= gap * 0.9
    }
    if (!hit) return 0
    const base = at(u, v, d)
    const accent = green
    const nx = at(u + 0.02, v, d) - base
    const ny = at(u, v + 0.02, d) - base
    const nz = at(u, v, d + 0.02) - base
    const lit = max(0, (nx * -0.5 + ny * 0.68 + nz * 0.54) / (hypot(nx, ny, nz) || 1))
    if (ink) {
      out.tone = INK
      return 0.98 - lit * 0.9
    }
    out.tone = GREEN
    return accent ? 0.7 + lit * 0.4 : 0.1 + lit * 0.8
  }, null)
}

// Blends three shapes into each other as the pinned section scrolls.
const ease = (n) => { const c = min(1, max(0, n)); return c * c * (3 - 2 * c) }
function drawMorph(ctx, w, h, t, ids) {
  const box = ctx.canvas.closest('.features').getBoundingClientRect()
  const progress = min(2, max(0, (-box.top / max(1, box.height - window.innerHeight)) * 2))
  const step = progress < 1 ? 0 : 1
  const mix = ease((progress - step - 0.3) / 0.4)
  const [from, to] = [shapes[ids[step]], shapes[ids[step + 1]]]
  const shape = mix === 0 ? from : mix === 1 ? to : (x, y, z, now) => {
    const a = from(x, y, z, now)
    const first = green
    const b = to(x, y, z, now)
    if (mix < 0.5) green = first
    return a + (b - a) * mix
  }
  render(ctx, w, h, t, shape, swing(t), 'green')
}

export function MorphSolid({ ids }) {
  const ref = useRef(null)
  const draw = useMemo(() => (ctx, w, h, t) => drawMorph(ctx, w, h, t, ids), [ids])
  useCanvasLoop(ref, draw, { scale: 1 / 3, fps: 24, followScroll: true })
  return <canvas ref={ref} aria-hidden="true" />
}

export default function Solid({ id, look = 'green' }) {
  const ref = useRef(null)
  const draw = useMemo(() => (ctx, w, h, t) => render(ctx, w, h, t, shapes[id], FACING.has(id) ? swing(t) : t * 0.45, look), [id, look])
  useCanvasLoop(ref, draw, { scale: look === 'ink' ? 1 / 2 : 1 / 3, fps: 15 })
  return <canvas ref={ref} className="solid" aria-hidden="true" />
}
