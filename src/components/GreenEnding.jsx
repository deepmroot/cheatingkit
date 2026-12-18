import { useRef } from 'react'
import { hash } from './dither.js'
import { useCanvasLoop } from './useCanvasLoop.js'

// Columns of green climbing out of the black.
function drawRise(ctx, w, h, t) {
  const count = w > 700 ? 22 : 10
  const wide = w / count
  ctx.clearRect(0, 0, w, h)
  for (let i = 0; i < count; i++) {
    const top = h * (0.12 + hash(i, 2) * 0.5 + Math.sin(t * (0.5 + hash(i, 4) * 0.7) + hash(i, 6) * 6) * 0.1)
    const fade = ctx.createLinearGradient(0, top, 0, h)
    fade.addColorStop(0, '#54d48300')
    fade.addColorStop(0.75, '#54d483cc')
    fade.addColorStop(1, '#54d483')
    ctx.fillStyle = fade
    ctx.fillRect(Math.floor(i * wide), top, Math.ceil(wide), h - top)
  }
}

// Flying slowly down a square tunnel.
function drawTunnel(ctx, w, h, t) {
  const [cx, cy] = [w / 2, h * 0.5]
  ctx.clearRect(0, 0, w, h)
  ctx.strokeStyle = '#0c0c0c'
  ctx.lineWidth = 1
  for (let i = 0; i < 9; i++) {
    const depth = ((i + (t * 0.35) % 1) / 9) ** 2.4
    ctx.globalAlpha = Math.min(0.5, depth * 1.6)
    ctx.strokeRect(cx - cx * depth * 1.5, cy - cy * depth * 1.5, w * depth * 1.5, h * depth * 1.5)
  }
  ctx.globalAlpha = 0.28
  ctx.beginPath()
  for (let i = 0; i <= 8; i++) {
    const p = i / 8
    for (const [x, y] of [[p * w, 0], [p * w, h], [0, p * h], [w, p * h]]) {
      ctx.moveTo(cx + (x - cx) * 0.07, cy + (y - cy) * 0.07)
      ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
  ctx.globalAlpha = 1
}

export default function GreenEnding({ id, title, body, ticker, children }) {
  const rise = useRef(null)
  const tunnel = useRef(null)
  useCanvasLoop(rise, drawRise)
  useCanvasLoop(tunnel, drawTunnel)
  return (
    <section className="ending" id={id}>
      <canvas ref={rise} className="ending-rise" aria-hidden="true" />
      <div className="ending-screen">
        <canvas ref={tunnel} aria-hidden="true" />
        <h2>{title[0]}<br />{title[1]}</h2>
        <p>{body}</p>
        <div className="button-row">{children}</div>
      </div>
      <div className="ticker">
        {[0, 1].map((copy) => <ul key={copy} aria-hidden={copy === 1 || undefined}>{[...ticker, ...ticker].map((line, index) => <li key={index} aria-hidden={index >= ticker.length || undefined}>{line}</li>)}</ul>)}
      </div>
    </section>
  )
}
