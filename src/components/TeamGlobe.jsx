import { rich } from './rich.jsx'
import { useMemo, useRef } from 'react'
import { partners } from '../data/team.js'
import { land } from '../data/land.js'
import Button from './Button.jsx'
import { ASH, dither, GREEN, STEEL } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

const { PI, sin, cos, asin, atan2, sqrt, floor, max, abs, acos } = Math
const isLand = (lon, lat) => {
  const i = floor((((lon / PI) * 90 + 90) % 180 + 180) % 180)
  const j = Math.min(89, max(0, floor(90 - (lat / PI) * 180) >> 1))
  return (parseInt(land[j][i >> 2], 16) >> (3 - (i & 3))) & 1
}
const TILT = 0.38
// Points on the globe that link up, as [longitude, latitude] in radians.
const links = [[[-1.7, 0.75], [-0.1, 0.9]], [[-0.1, 0.9], [0.2, 0.1]], [[1.35, 0.35], [1.85, 0.05]], [[2.35, 0.62], [1.85, 0.05]], [[-0.85, -0.35], [-1.7, 0.75]], [[2.5, -0.6], [1.85, 0.05]]]
const toPoint = ([lon, lat]) => [cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)]
const arcs = links.map(([a, b]) => {
  const [p, q] = [toPoint(a), toPoint(b)]
  const gap = acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2])
  return Array.from({ length: 41 }, (_, n) => {
    const k = n / 40
    const [u, v] = [sin((1 - k) * gap) / sin(gap), sin(k * gap) / sin(gap)]
    const lift = 1 + sin(k * PI) * 0.16 * gap
    return p.map((value, axis) => (value * u + q[axis] * v) * lift)
  })
})

function drawGlobe(ctx, w, h, t) {
  const r = w * 0.43
  const [cx, cy] = [w / 2, w * 0.5]
  const turn = t * 0.13 + 1
  const [st, ct] = [sin(TILT), cos(TILT)]
  dither(ctx, w, h, (x, y, out) => {
    const u = (x + 0.5 - cx) / r
    const v = (cy - y - 0.5) / r
    const d = u * u + v * v
    if (d > 1) {
      out.tone = GREEN
      return max(0, 0.22 - (sqrt(d) - 1) * 1.6)
    }
    const z = sqrt(1 - d)
    const b = v * ct + z * st
    const c = z * ct - v * st
    const lat = asin(b)
    const lon = atan2(u, c) - turn
    const lit = max(0, u * -0.45 + v * 0.6 + z * 0.66)
    if (isLand(lon, lat)) {
      out.tone = GREEN
      return 0.16 + lit * 0.85
    }
    const line = abs(((lon / PI) * 6 + 600) % 1 - 0.5) > 0.5 - 0.02 / max(0.25, cos(lat)) || abs(((lat / PI) * 12 + 60) % 1 - 0.5) > 0.47
    out.tone = line ? ASH : STEEL
    return line ? 0.12 + lit * 0.4 : 0.02 + lit * 0.13
  }, null)

  const place = ([x, y, z]) => {
    const a = x * cos(turn) + z * sin(turn)
    const c = z * cos(turn) - x * sin(turn)
    return [cx + a * r, cy - (y * ct - c * st) * r, y * st + c * ct]
  }
  arcs.forEach((arc, index) => {
    const head = ((t * 0.28 + index * 0.37) % 1.5) * 40
    arc.forEach((point, n) => {
      const [x, y, z] = place(point)
      if (z < 0.02 && sqrt((x - cx) ** 2 + (y - cy) ** 2) < r) return
      ctx.fillStyle = n <= head && n > head - 9 ? '#fafafa' : '#54d483'
      ctx.fillRect(floor(x), floor(y), n <= head && n > head - 9 ? 2 : 1, n <= head && n > head - 9 ? 2 : 1)
    })
    for (const end of [arc[0], arc[40]]) {
      const [x, y, z] = place(end)
      if (z < 0.05) continue
      ctx.fillStyle = '#0c0c0c'
      ctx.fillRect(floor(x) - 4, floor(y) - 4, 9, 9)
      ctx.fillStyle = '#54d483'
      ctx.fillRect(floor(x) - 3, floor(y) - 3, 7, 7)
      ctx.fillStyle = '#0c0c0c'
      ctx.fillRect(floor(x) - 1, floor(y) - 1, 3, 3)
    }
  })
}

export default function TeamGlobe({ id }) {
  const ref = useRef(null)
  const draw = useMemo(() => drawGlobe, [])
  useCanvasLoop(ref, draw, { scale: 1 / 3, fps: 18 })
  const { title, body, notes, points, cta, href } = partners
  return (
    <section className="globe" id={id}>
      <div className="wrap">
        <header><h2>{title}</h2><p>{rich(body)}</p></header>
        <div className="globe-view">
          <canvas ref={ref} aria-hidden="true" />
          {notes.map(([name, text]) => <p key={name} className="globe-note"><b>{name}</b>{text}</p>)}
        </div>
        <ul className="handles">
          {points.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{rich(text)}</p></li>)}
        </ul>
        <div className="globe-end"><Button href={href} arrow>{cta}</Button></div>
      </div>
    </section>
  )
}
