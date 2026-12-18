import { useRef } from 'react'
import { hash } from '../dither.js'
import { useCanvasLoop } from '../useCanvasLoop.js'
import { ramp, useTicks, useTimeline } from './useTimeline.js'
import Visual from './Visual.jsx'

const GREEN = '#54d483'

// A padlock on a -1 to 1 grid, used as a stencil for the digits.
function lock(x, y) {
  if (y > -0.08) {
    if (Math.abs(x) > 0.62 || y > 0.82) return 0
    const keyhole = Math.hypot(x, y - 0.27) < 0.15 || (Math.abs(x) < 0.06 && y > 0.27 && y < 0.58)
    return keyhole ? 2 : 1
  }
  const r = Math.hypot(x, Math.max(0, -(y + 0.4)) || 0)
  return r > 0.27 && r < 0.46 && y > -0.88 ? 1 : 0
}

function drawBits(ctx, w, h, t) {
  const [cw, ch] = [11, 13]
  const cols = Math.floor(w / cw)
  const rows = Math.floor(h / ch)
  const size = Math.min(w, h) * 0.5
  const beat = Math.floor(t * 9)
  const cycle = t % 9
  const formed = Math.min(1, Math.max(0, (cycle - 0.5) / 2)) * Math.min(1, Math.max(0, (9 - cycle) / 0.9))
  ctx.clearRect(0, 0, w, h)
  ctx.font = '11px "OpenTUI Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) * cw + (w - cols * cw) / 2
      const y = (row + 0.5) * ch
      const part = hash(col, row) < formed ? lock((x - w / 2) / size, (y - h / 2) / size) : 0
      const flip = hash(col + beat * 3.1, row) > 0.965
      if (part === 2) continue
      ctx.fillStyle = part ? (flip ? '#fafafa' : GREEN) : flip ? '#8c8c8c' : '#3a3a3a'
      ctx.fillText(part ? '1' : flip ? '1' : '0', x, y)
    }
  }
}

function Bits() {
  const ref = useRef(null)
  useCanvasLoop(ref, drawBits, { scale: 1 / 2, fps: 12 })
  return <canvas ref={ref} aria-hidden="true" />
}

// Runs of green work along the rows, leaving the odd one marked.
function drawDots(ctx, w, h, t) {
  const gap = 13
  const cols = Math.floor(w / gap)
  const rows = Math.floor(h / gap)
  const left = (w - (cols - 1) * gap) / 2
  const top = (h - (rows - 1) * gap) / 2
  ctx.clearRect(0, 0, w, h)
  for (let row = 0; row < rows; row++) {
    const speed = 5 + hash(row, 3) * 9
    const active = hash(row, 7) > 0.45
    const head = active ? ((t * speed + hash(row, 1) * 60) % (cols + 22)) - 8 : -99
    const length = 4 + Math.floor(hash(row, 5) * 6)
    for (let col = 0; col < cols; col++) {
      const behind = head - col
      const on = behind >= 0 && behind < length
      const marked = hash(col, row + 40) > 0.972
      const x = left + col * gap
      const y = top + row * gap
      if (on || marked) {
        ctx.fillStyle = on ? GREEN : '#fafafa'
        ctx.fillRect(x - 3.5, y - 3.5, 7, 7)
      } else {
        ctx.strokeStyle = '#484848'
        ctx.strokeRect(x - 2.5, y - 2.5, 5, 5)
      }
    }
  }
}

function Dots() {
  const ref = useRef(null)
  useCanvasLoop(ref, drawDots, { scale: 1 / 2, fps: 18 })
  return <canvas ref={ref} aria-hidden="true" />
}

// A file's trip from the company to a customer.
const stops = [
  { name: 'company', note: 'builds it', x: 100, y: 590, label: [26, -2, 'start'] },
  { name: 'build server', note: 'packs it', x: 72, y: 330, label: [30, 8, 'start'] },
  { name: 'update server', note: 'sends it', x: 280, y: 190, label: [0, -40, 'middle'] },
  { name: 'customer', note: 'runs it', x: 318, y: 430, label: [0, 36, 'middle'] },
]
const legs = stops.slice(1).map((to, index) => ({ from: stops[index], to }))

function Route() {
  const { ref, t } = useTimeline(8.5)
  return (
    <svg ref={ref} viewBox="0 0 400 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className="route-land"><path d="M-10 60 180 20 410 70V250L250 290 120 260-10 300z" /><path d="M170 400 410 340V690H230L150 560z" /></g>
      <g className="route-faint">{stops.flatMap((a, i) => stops.slice(i + 1).map((b) => <path key={a.name + b.name} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />))}<path d="M72 330-10 210M280 190 410 120M318 430 410 520M100 590 260 690" /></g>
      {legs.map(({ from, to }, index) => {
        const p = ramp(t, 0.7 + index * 1.5, 1.1)
        const back = ramp(t, 5.3, 1.2)
        const [x, y] = [from.x + (to.x - from.x) * p, from.y + (to.y - from.y) * p]
        const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
        const [mx, my] = [(from.x + to.x) / 2 + (to.y - from.y) * 0.14, (from.y + to.y) / 2 - (to.x - from.x) * 0.14]
        return (
          <g key={to.name}>
            <path className="route-back" d={`M${from.x} ${from.y}Q${mx} ${my} ${to.x} ${to.y}`} opacity={back} />
            {p > 0 && <path className="route-line" d={`M${from.x} ${from.y}L${x} ${y}`} />}
            {p > 0.02 && p < 0.99 && <path className="route-head" d="M0 0-11-5v10z" transform={`translate(${x} ${y}) rotate(${angle})`} />}
          </g>
        )
      })}
      {stops.map(({ name, note, x, y, label: [lx, ly, anchor] }, index) => {
        const reached = t > (index ? 0.7 + (index - 1) * 1.5 + 0.8 : 0.3)
        const pop = ramp(t, index ? 0.7 + (index - 1) * 1.5 + 0.8 : 0.3, 0.5)
        const box = 26 - 12 * pop
        return (
          <g key={name} transform={`translate(${x} ${y})`} className={reached ? 'is-reached' : undefined}>
            {reached && <path className="route-box" d={`M${-box} ${-box + 8}V${-box}h8M${box - 8} ${-box}h8v8M${box} ${box - 8}v8h-8M${-box + 8} ${box}h-8v-8`} />}
            <rect className="route-stop" x="-6" y="-6" width="12" height="12" />
            <text x={lx} y={ly} textAnchor={anchor}>{name}</text><text x={lx} y={ly + 17} textAnchor={anchor} className="route-note">{note}</text>
          </g>
        )
      })}
    </svg>
  )
}

const checks = [
  ['sign-in', 'passed'],
  ['updates', 'needs a fix'],
  ['file upload', 'passed'],
  ['settings', 'passed'],
  ['reset email', 'needs a look'],
  ['export', 'passed'],
  ['sign-up', 'passed'],
]

function Checklist() {
  const { ref, n } = useTicks(950)
  return (
    <div className="checks" ref={ref} aria-hidden="true">
      <div className="checks-head"><span>part</span><span>result</span></div>
      <div className="checks-rows">
        {Array.from({ length: 8 }, (_, slot) => {
          const index = n + slot - 1
          const [part, result] = checks[((index % checks.length) + checks.length) % checks.length]
          return <div key={index} className={result === 'passed' ? undefined : 'is-lit'} style={{ '--slot': slot - 1 }}><span>{part}</span><span>{result}</span></div>
        })}
      </div>
    </div>
  )
}

function Pages() {
  const { ref, n } = useTicks(2100)
  return (
    <div className="pages" ref={ref} aria-hidden="true">
      {[-2, -1, 0, 1, 2].map((place) => {
        const index = n + place
        return (
          <div key={index} className={place === 0 ? 'is-lit' : undefined} style={{ '--place': place }}>
            <b />{[0, 1, 2, 3, 4].map((line) => <i key={line} style={{ width: `${48 + hash(index, line) * 50}%` }} className={line === Math.abs(index) % 4 + 1 ? 'is-covered' : undefined} />)}
          </div>
        )
      })}
    </div>
  )
}

const tiles = [
  { id: 'bits', title: 'Read every byte.', text: 'Noise turns into something you can understand.', picture: <Bits /> },
  { id: 'route', title: 'Follow the file.', text: 'From the company that builds it to the person who runs it.', picture: <Route /> },
  { id: 'dots', title: 'Check the lot.', text: 'Row by row, until nothing is left unread.', picture: <Dots /> },
  { id: 'checks', title: 'Sort what matters.', text: 'Most things pass. A few need work.', picture: <Checklist /> },
  { id: 'pages', title: 'Write it down.', text: 'Clear pages, with the private parts covered.', picture: <Pages /> },
]

export default function Bento() {
  return (
    <Visual id="inside" title="What a review involves." body="While we go through a company’s software, these ==five things happen at once==.">
      <div className="bento">
        {tiles.map(({ id, title, text, picture }) => (
          <article key={id} className={`bento-${id}`}><p><b>{title}</b> {text}</p><div>{picture}</div></article>
        ))}
      </div>
    </Visual>
  )
}
