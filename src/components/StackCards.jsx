import { rich } from './rich.jsx'
import { useMemo, useRef } from 'react'
import { hash } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

// Big square pixels with a green glow drifting through them.
const SHADES = ['#0f1311', '#14241b', '#1b3a28', '#27593b', '#368a58', '#54d483', '#b9f0cd']
function Pixels({ seed }) {
  const ref = useRef(null)
  const draw = useMemo(() => (ctx, w, h, t) => {
    const size = 26
    for (let y = 0; y * size < h; y++) {
      for (let x = 0; x * size < w; x++) {
        const px = (x * size) / w
        const py = (y * size) / h
        const a = Math.hypot((px - 0.72 - Math.sin(t * 0.35 + seed) * 0.14) * (w / h), py - 0.5 - Math.cos(t * 0.28 + seed * 2) * 0.26)
        const b = Math.hypot((px - 0.9 + Math.cos(t * 0.3 + seed * 3) * 0.12) * (w / h), py - 0.3 - Math.sin(t * 0.42 + seed) * 0.3)
        const noise = hash(x + seed * 9, y + Math.floor(t * 1.6 + hash(x, y) * 5) * 0.37)
        const glow = Math.max(0, 1 - a * 1.5) + Math.max(0, 0.75 - b * 1.7) + noise * 0.28 * px
        ctx.fillStyle = SHADES[Math.max(0, Math.min(SHADES.length - 1, Math.floor(glow * 6.4)))]
        ctx.fillRect(x * size, y * size, size, size)
      }
    }
  }, [seed])
  useCanvasLoop(ref, draw, { scale: 1 / 2, fps: 14 })
  return <canvas ref={ref} aria-hidden="true" />
}

const icons = {
  find: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z" />,
  fix: <path d="M4 4h16v16H4zM8 12l3 3 5-6" />,
  teach: <path d="M4 5h7v14H4zM13 5h7v14h-7zM7 9h1M7 12h1M16 9h1M16 12h1" />,
}

export default function StackCards({ id, title, items }) {
  return (
    <section className="stack" id={id}>
      <div className="wrap">
        <h2>{title[0]}<br />{title[1]}</h2>
        <ol>
          {items.map(({ icon, name, line, points }, index) => (
            <li key={name} style={{ '--i': index }}>
              <header><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{icons[icon]}</svg><h3>{name}</h3></header>
              <div>
                <Pixels seed={index + 1} />
                <p>{rich(line)}</p>
                <dl>{points.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{rich(text)}</dd></div>)}</dl>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
