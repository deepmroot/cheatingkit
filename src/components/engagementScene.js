import { createCamera } from './blocks.js'
import { ASH, GREEN, PAPER, STEEL } from './dither.js'

// Four looping 3D scenes for "One issue, start to finish", in the site's dither.
const { sin, cos, abs, min, max, floor, PI } = Math
const ease = (n) => { const k = min(1, max(0, n)); return k * k * (3 - 2 * k) }
const pulse = (t, from, len) => ease((t - from) / len) * (1 - ease((t - from - len) / 0.3))
const { draw } = createCamera(0.62, 0.34, 0.2, [0.3, 0.95, 0.62])

const front = (face, local, n, light, out) => {
  // Detailed front face per block kind; otherwise flat shaded.
  if (face !== 2 || !n.kind) { out.tone = n.tone; return light * (n.glow ?? 1) }
  const [u, v] = local
  if (n.kind === 'screen') {
    out.tone = v > 0.72 ? ASH : n.lit ? GREEN : STEEL
    if (v > 0.72) return 0.5
    const bar = abs((v * 4 % 1) - 0.5) > 0.34 && u > -0.7 && u < 0.4
    return bar ? (n.lit ? 0.7 : 0.25) : 0.08
  }
  if (n.kind === 'doc') {
    out.tone = PAPER
    const cover = n.cover != null && abs(v - n.cover) < 0.11
    if (cover) { out.tone = GREEN; return 0.85 }
    const line = [0.6, 0.34, 0.08, -0.18, -0.44, -0.7].some((ly, i) => abs(v - ly) < 0.05 && u > -0.72 && u < (i % 2 ? 0.3 : 0.66))
    return line ? 0.1 : 0.92
  }
  out.tone = n.tone
  return light * (n.glow ?? 1)
}
const paint = (n, light, p, out, face) => front(face, [(p.x - n.x) / n.a, (p.y - n.y) / n.b], n, light, out)

// 1. Map the product; a sweep checks each part, settles on the desktop app.
const PARTS = [{ x: -1.05, tall: 0.34 }, { x: -0.35, tall: 0.52 }, { x: 0.35, tall: 0.72, pick: true }, { x: 1.05, tall: 0.44 }]
function drawChoose(ctx, w, h, t) {
  const k = t % 5
  const sweep = -1.6 + ease(k / 2.4) * 3.2
  const blocks = [{ x: 0, y: -0.62, z: 0, a: 1.5, b: 0.08, c: 0.5, tone: STEEL, glow: 0.5 }]
  PARTS.forEach((part, i) => {
    const checked = sweep > part.x
    const picked = part.pick && k > 2.6
    const rise = picked ? ease((k - 2.6) / 0.6) * 0.14 : 0
    blocks.push({
      kind: 'screen', x: part.x, y: -0.54 + part.tall + rise, z: 0, a: 0.26, b: part.tall, c: 0.22,
      tone: picked ? GREEN : ASH, lit: picked, glow: picked ? 1.2 : k > 2.6 ? 0.4 : abs(part.x - sweep) < 0.2 ? 1.3 : checked ? 0.75 : 0.5,
    })
  })
  draw(ctx, w, h, blocks, paint)
}

// 2. An update reaches the customer's PC with nothing checking it.
function line(ctx, w, h, fix, t) {
  const k = t % 3.2
  const server = { kind: 'screen', x: -1.15, y: -0.1, z: 0, a: 0.34, b: 0.42, c: 0.3, tone: GREEN, lit: true, glow: 1 }
  const pc = { kind: 'screen', x: 1.15, y: -0.1, z: 0, a: 0.34, b: 0.42, c: 0.3 }
  const base = { x: 0, y: -0.56, z: 0, a: 1.7, b: 0.07, c: 0.42, tone: STEEL, glow: 0.45 }
  const go = ease(k / 1.5)
  const stopAt = fix ? -0.05 : 2.4
  const px = min(stopAt, -1.15 + go * 2.4)
  const hit = fix && px >= stopAt - 0.02
  const ran = !fix && k > 1.7
  pc.tone = ran ? PAPER : GREEN
  pc.lit = ran
  pc.glow = ran ? 1.2 : 1
  const blocks = [base, server, pc]
  if (fix) blocks.push({ x: 0, y: -0.1, z: 0, a: 0.08, b: 0.5, c: 0.34, tone: GREEN, glow: 1 + (hit ? 0.3 * sin(t * 8) : 0) })
  if (k < (fix ? 1.9 : 2.4)) {
    const back = hit ? min(0.4, (k - 1.5) * 0.6) : 0
    blocks.push({ x: px - back, y: -0.1, z: 0.18, a: 0.14, b: 0.14, c: 0.14, tone: PAPER, glow: 1.2 })
  }
  draw(ctx, w, h, blocks, paint)
}

// 3. The report, with the private line covered, copied to the public.
function drawLesson(ctx, w, h, t) {
  const k = t % 5.5
  const cover = k > 1.8 ? 0.08 : null // the private line (middle)
  const spread = ease((k - 2.8) / 1.4)
  const blocks = [{ x: 0, y: -0.62, z: 0, a: 1.4, b: 0.07, c: 0.5, tone: STEEL, glow: 0.45 }]
  const copies = spread > 0 ? 2 : 0
  for (let n = -copies; n <= copies; n++) {
    const s = n === 0 ? 1 : spread
    blocks.push({
      kind: 'doc', x: n * 0.62 * spread, y: -0.05 + sin(t * 1.2 + n) * 0.02 * (n ? 1 : 0), z: -abs(n) * 0.2 - n * 0.01,
      a: 0.5 * (1 - abs(n) * 0.08), b: 0.62 * (1 - abs(n) * 0.06), c: 0.04, tone: PAPER, cover: s > 0.3 ? cover : null, glow: 1,
    })
  }
  draw(ctx, w, h, blocks, paint)
}

const scenes = {
  choose: drawChoose,
  confirm: (ctx, w, h, t) => line(ctx, w, h, false, t),
  fix: (ctx, w, h, t) => line(ctx, w, h, true, t),
  lesson: drawLesson,
}
export function drawEngagement(ctx, w, h, scene, t) {
  ;(scenes[scene] || drawChoose)(ctx, w, h, t)
}

// Loop length per scene, and the tracker card that fills while it plays.
export const PERIODS = { choose: 5, confirm: 3.2, fix: 3.2, lesson: 5.5 }
export const ENGAGEMENT_CARDS = {
  choose: { title: 'Example product', rows: [['Web app', 'Checked', 'ok'], ['API', 'Checked', 'ok'], ['Desktop app', 'Start here', 'bad']] },
  confirm: { title: 'The test', rows: [['Update file', 'Swapped'], ['A check?', 'None', 'bad'], ['Customer PC', 'Ran it', 'bad']] },
  fix: { title: 'After the fix', rows: [['Update check', 'Added', 'ok'], ['Fake update', 'Blocked', 'ok'], ['Customer PC', 'Safe', 'ok']] },
  lesson: { title: 'What we publish', rows: [['The method', 'Public', 'ok'], ['Company name', 'Private'], ['Risky details', 'Private']] },
}
