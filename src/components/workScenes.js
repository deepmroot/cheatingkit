import { createCamera } from './blocks.js'
import { ASH, dither, GREEN, hash, PAPER, STEEL } from './dither.js'

// One object that tells three stories as you scroll. A product made of blocks
// folds into a finished app, which comes apart, closes and rounds into an AI model.
// Each story has four steps: `step` is which one, `k` how far through it (0 to 1),
// and `now` is the clock, used only for small movements while nobody scrolls.
const { sin, cos, abs, min, max, floor, sqrt, asin, atan2, PI } = Math
const clamp = (n) => min(1, max(0, n))
const ease = (n) => { const k = clamp(n); return k * k * (3 - 2 * k) }

// Straight-on camera, above and to one side. Fixed, so labels can point at things.
const YAW = 0.72
const PITCH = 0.56
const [sy, cy, sp, cp] = [sin(YAW), cos(YAW), sin(PITCH), cos(PITCH)]
const ZOOM = 0.2
const { draw: drawBlocks, project } = createCamera(YAW, PITCH, ZOOM)

// 1. A product as a set of blocks: checked, one problem found, fixed, checked again.
const city = Array.from({ length: 25 }, (_, n) => {
  const [i, j] = [n % 5, floor(n / 5)]
  const tall = 0.14 + hash(i + 3, j + 7) * 0.42
  return { x: (i - 2) * 0.62, z: (j - 2) * 0.62, a: 0.25, c: 0.25, b: tall, y: tall - 0.5, weak: i === 3 && j === 3 }
})
const weak = city.find((n) => n.weak)
weak.b = 0.5
weak.y = 0
const ground = { x: 0, y: -0.56, z: 0, a: 1.66, b: 0.05, c: 1.66, ground: true }
// The last block waits inside the floor, so both shapes have 27.
const cityBlocks = [...city, ground, { x: 0, y: -0.56, z: 0, a: 0.04, b: 0.04, c: 0.04, ground: true }]

function paintCity(step, k, now) {
  const line = step === 0 || step === 3 ? -1.9 + ease(k * 1.15) * 3.8 : 9
  const repaired = step === 2 ? -0.5 + ease(k * 1.15) * 1.02 : step === 3 ? 9 : -9
  return (n, light, p, out) => {
    if (abs(p.x - line) < 0.035) { out.tone = PAPER; return 1 }
    if (n.ground) { out.tone = STEEL; return light * 0.5 }
    if (n.weak && step > 0) {
      if (p.y < repaired) return light + 0.1
      out.tone = PAPER
      return step === 1 ? light * (0.72 + 0.28 * sin(now * 5)) + 0.12 : light
    }
    if (step === 0 && p.x > line) { out.tone = ASH; return light * 0.55 }
    return light * (step === 1 || step === 2 ? 0.42 : 0.95)
  }
}

// 2. A finished app as a closed cube: opened, read, one piece that should not be there.
const HALF = 0.29
const pieces = Array.from({ length: 27 }, (_, n) => {
  const [i, j, k] = [(n % 3) - 1, (floor(n / 3) % 3) - 1, floor(n / 9) - 1]
  return { i, j, k, x: 0, y: 0, z: 0, a: HALF, b: HALF, c: HALF, seed: hash(n, 4), extra: i === 1 && j === 1 && k === 1 }
})
function placePieces(open, lift, now) {
  const gap = HALF * 2 + open * 0.3
  for (const n of pieces) {
    n.x = n.i * gap
    n.y = n.j * gap + open * sin(now * 1.3 + n.seed * 6) * 0.025 + (n.extra ? lift * 0.42 : 0)
    n.z = n.k * gap
  }
}
function paintPieces(step, k) {
  const read = step < 2 ? 9 : step === 2 ? 1.6 - ease(k * 1.15) * 3.2 : -9
  return (n, light, p, out) => {
    if (step === 2 && abs(p.y - read) < 0.03) { out.tone = PAPER; return 1 }
    if (p.y < read) {
      out.tone = ASH
      return light * (0.45 + 0.3 * hash(floor(p.x * 12) + floor(p.z * 12) * 3, floor(p.y * 12)))
    }
    if (n.extra && step === 3) { out.tone = PAPER; return light + 0.12 }
    return light * (step === 3 ? 0.95 - 0.45 * ease(k * 3) : 0.95)
  }
}

// Blocks leave one by one, swing out a little and settle into the cube.
const flying = pieces.map((piece, n) => ({ from: cityBlocks[n], to: piece, go: 0 }))
function drawFold(ctx, w, h, m, now) {
  placePieces(0, 0, now)
  for (const n of flying) {
    n.go = ease((m - n.to.seed * 0.35) / 0.65)
    const out = 1 + sin(n.go * PI) * 0.45
    for (const key of 'xyz') n[key] = (n.from[key] + (n.to[key] - n.from[key]) * n.go) * out
    for (const key of 'abc') n[key] = n.from[key] + (n.to[key] - n.from[key]) * n.go
  }
  const [before, after] = [paintCity(3, 1, now), paintPieces(0, 0)]
  drawBlocks(ctx, w, h, flying, (n, light, p, out) => (n.go < 0.5 ? before(n.from, light, p, out) : after(n.to, light, p, out)))
}

// The closed cube swells into a ball, and its square tiles become the model's.
const RADIUS = 1.1
function drawRound(ctx, w, h, e, now) {
  const unit = w * ZOOM
  const core = (1 - e) * HALF * 3
  const round = e * RADIUS
  const far = (x, y, z) => {
    const a = max(0, abs(x) - core)
    const b = max(0, abs(y) - core)
    const c = max(0, abs(z) - core)
    return sqrt(a * a + b * b + c * c) - round - 0.004
  }
  dither(ctx, w, h, (px, py, out) => {
    const u = (px + 0.5 - w / 2) / unit
    const v = (h / 2 - py - 0.5) / unit
    if (u * u + v * v > 2.4) return 0
    const [ox, oy, oz] = [u * cy - v * sp * sy, v * cp, -v * sp * cy - u * sy]
    let d = 1.7
    let gap = 1
    let [x, y, z] = [0, 0, 0]
    for (let i = 0; i < 40 && d > -1.7; i++) {
      x = ox + d * cp * sy
      y = oy + d * sp
      z = oz + d * cp * cy
      gap = far(x, y, z)
      if (gap < 0.008) break
      d -= gap
    }
    if (gap >= 0.008) return 0
    const [nx, ny, nz] = [far(x + 0.02, y, z) - gap, far(x, y + 0.02, z) - gap, far(x, y, z + 0.02) - gap]
    const size = sqrt(nx * nx + ny * ny + nz * nz) || 1
    out.tone = GREEN
    if (hash(px, py) > e) {
      const light = min(0.95, (max(0, nx) * 0.3 + max(0, ny) * 0.92 + max(0, nz) * 0.56) / size)
      const seam = (n, normal) => normal / size < 0.8 && HALF - abs(((n / (HALF * 2) + 10.5) % 1) - 0.5) * HALF * 2 < 0.022
      return light * (seam(x, nx) || seam(y, ny) || seam(z, nz) ? 0.35 : 0.95)
    }
    return modelTile(u / RADIUS, v / RADIUS, now, 0, out)
  }, null)
}

// One point on the model's surface: square tiles that light up as it works.
function modelTile(u, v, now, awake, out) {
  const z = sqrt(max(0, 1 - u * u - v * v))
  const a = (atan2(u, z) + now * 0.3) / PI * 9 + 90
  const b = (asin(max(-1, min(1, v))) / PI) * 10 + 10
  const [i, j] = [floor(a), floor(b)]
  if (min(a - i, 1 - a + i) < 0.09 || min(b - j, 1 - b + j) < 0.09) return 0
  const lit = max(0, u * -0.45 + v * 0.55 + z * 0.7)
  const busy = hash(i % 18, j + floor(now * 1.6 + hash(i % 18, j) * 5)) > 0.72
  const reach = awake * 2.3 > u + 1.1
  out.tone = reach || busy ? GREEN : ASH
  return reach ? 0.25 + lit * 0.8 : busy ? 0.2 + lit * 0.6 : 0.05 + lit * 0.42
}

// 3. A question sent to an AI model: turned away, then sent again with context.
function drawModel(ctx, w, h, step, k, now) {
  const intro = step ? 1 : ease(k * 4)
  const r = w * 0.22
  const [cx, cy0] = [w * 0.5, h * 0.5]
  const blocked = step === 1 ? 1 - ease((k - 0.1) / 0.8) : 0
  const gate = step === 3 ? 1 - ease(k * 4) : 1
  const awake = step === 3 ? ease((k - 0.22) / 0.3) : 0
  dither(ctx, w, h, (x, y, out) => {
    const u = (x + 0.5 - cx) / r
    const v = (cy0 - y - 0.5) / r
    const d = sqrt(u * u + v * v)
    if (d < 1) {
      return modelTile(u, v, now, awake, out)
    }
    // The shell in front of the model, on the side the question comes from.
    if (abs(d - 1.22) < 0.045 && u < 0) {
      const opening = abs(v) < (1 - gate) * 0.55
      if (opening) return 0
      const near = max(0, 1 - abs(v) * 1.3)
      out.tone = blocked > 0.05 ? PAPER : GREEN
      return (0.4 + blocked * near) * intro
    }
    if (awake && d < 1.5) { out.tone = GREEN; return max(0, 0.3 - abs(d - 1.1) * 1.2) * awake }
    return 0
  }, null)

  const put = (x, y, size, colour) => {
    ctx.fillStyle = colour
    ctx.fillRect(floor(x - size / 2), floor(y - size / 2), size, size)
  }
  const [green, white] = ['#54d483', '#fafafa']
  if (!intro) return
  ctx.globalAlpha = intro
  for (let x = 3; x < w; x += 5) if (x < cx - r * 1.3 || x > cx + r * 1.12) put(x, cy0, 1, '#8c8c8c')
  ctx.globalAlpha = 1
  const [start, wall] = [w * 0.07, cx - r * 1.22 - 8]
  const size = 11
  const at = step === 0 ? start + (wall - start) * ease(k * 1.05)
    : step === 1 ? wall - (wall - start) * ease((k - 0.08) / 0.6)
      : step === 2 ? start : start + (cx - r - start) * ease(k * 3.6)
  if ((step || k > 0.08) && (step < 3 || k < 0.28)) {
    put(at, cy0, size, white)
    put(at, cy0, size - 4, '#0c0c0c')
    put(at, cy0, 3, white)
    // The details that were missing, joining the question one at a time.
    for (let n = 0; n < 3; n++) {
      const joined = step === 3 ? 1 : step === 2 ? ease((k - 0.1 - n * 0.22) * 4) : 0
      if (!joined) continue
      const away = 10 + (1 - joined) * 34
      const [dx, dy] = [[0, -1], [0, 1], [1, 0]][n]
      put(at + dx * away, cy0 + dy * away, 7, green)
    }
  }
  if (step === 3 && k > 0.45) {
    const count = w > 150 ? 4 : 2
    for (let n = 0; n < count; n++) {
      const q = (k - 0.45 - (n * 0.4) / count) / 0.4
      if (q > 0 && q < 1) put(cx + r * 1.1 + (w - cx - r * 1.1) * q, cy0, w > 150 ? 7 : 5, green)
    }
  }
}

// Where the labels point, as percentages of the picture.
export const points = {
  weak: project([weak.x, 0.5, weak.z]),
  extra: project([0.88, 1.6, 0.88]),
  question: [2, 40],
  answer: [100, 40],
}

// story 0, 1 or 2. m is how far the object has turned into the next one.
export function drawWork(ctx, w, h, story, step, k, m, now) {
  if (story === 2) return drawModel(ctx, w, h, step, k, now)
  if (story === 0) {
    if (m > 0) return drawFold(ctx, w, h, m, now)
    return drawBlocks(ctx, w, h, cityBlocks, paintCity(step, k, now))
  }
  if (m > 0.4) return drawRound(ctx, w, h, ease((m - 0.4) / 0.6), now)
  const shut = 1 - ease(m / 0.4)
  placePieces((step === 0 ? 0 : step === 1 ? ease(k * 1.15) : 1) * shut, step === 3 ? ease(k * 3) * shut : 0, now)
  const paint = paintPieces(step, k)
  return drawBlocks(ctx, w, h, pieces, m > 0 ? (n, light, p, out) => {
    if (n.extra && shut < 0.5) return light * 0.95
    const shade = paint(n, light, p, out)
    return n.extra ? shade : light * (0.95 - 0.45 * shut)
  } : paint)
}
