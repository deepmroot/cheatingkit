import { rich } from './rich.jsx'
import { useRef } from 'react'
import { compare } from '../data/team.js'
import { dither, GREEN, hash, INK, STEEL } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'
import { useTimeline } from './visuals/useTimeline.js'

const { sin, abs, floor, max } = Math

// The same signal twice: jagged on one side, steady on the other.
function drawNoise(ctx, w, h, t) {
  dither(ctx, w, h, (x, y, out) => {
    const column = floor(x / 4)
    const tall = (0.08 + hash(column, floor(t * 5 + hash(column, 2) * 4)) ** 2 * 0.62) * (0.45 + (x / w) * 0.75)
    const far = abs(y - h * 0.56) / h
    out.tone = far < tall * 0.45 ? GREEN : STEEL
    return far < tall && x % 4 < 3 ? 0.62 - far * 0.9 : 0.015
  }, null)
}
function drawCalm(ctx, w, h, t) {
  dither(ctx, w, h, (x, y, out) => {
    const wave = h * (0.8 + sin(x * 0.022 - t * 0.8) * 0.06 + sin(x * 0.011 + t * 0.4) * 0.04)
    out.tone = INK
    return y > wave ? max(0, 0.34 - ((y - wave) / h) * 0.6) + 0.04 : 0
  }, null)
}

function Field({ draw }) {
  const ref = useRef(null)
  useCanvasLoop(ref, draw, { scale: 1 / 3, fps: 14 })
  return <canvas ref={ref} aria-hidden="true" />
}

export default function Compare({ id }) {
  const { ref, t } = useTimeline(10)
  const { title, body, messy, clear } = compare
  return (
    <section className="wrap compare" id={id}>
      <header><h2>{title}</h2><p>{rich(body)}</p></header>
      <div className="compare-sides handles" ref={ref}>
        <div className="compare-messy">
          <Field draw={drawNoise} />
          <h3>{messy.title}</h3>
          <ul>{messy.notes.map((note, index) => <li key={note} className={t > 0.4 + index * 0.55 ? 'is-in' : undefined} style={{ '--n': index }}>{note}</li>)}</ul>
        </div>
        <div className="compare-clear">
          <Field draw={drawCalm} />
          <h3>{clear.title}</h3>
          <ul>
            {clear.notes.map((note, index) => (
              <li key={note} className={t > 3.6 + index * 0.6 ? 'is-in' : undefined}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m3 9.500 4 4L15 5" /></svg>{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
