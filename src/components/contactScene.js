import { createCamera } from './blocks.js'
import { ASH, GREEN, hash, PAPER } from './dither.js'

// One set of blocks that keeps rearranging itself: an app window, a private
// message, a report, a shield with a tick, and a speech bubble.
// g green, w white, a grey. There are never more than COUNT blocks in a shape.
const shapes = [
  [
    'aaaaaaaaaaaa',
    'a..........a',
    'a.gg.ww.gg.a',
    'a.gg.ww.gg.a',
    'a..........a',
    'a.gg.gg.gg.a',
    'a.gg.gg.gg.a',
    'a..........a',
    'aaaaaaaaaaaa',
  ],
  [
    'gggggggggggg',
    'gg........gg',
    'g.gg....gg.g',
    'g...gwwg...g',
    'g....ww....g',
    'g..........g',
    'g..........g',
    'gggggggggggg',
  ],
  [
    'ggggggggg',
    'g.......g',
    'g.ww.aa.g',
    'g.ww.aa.g',
    'g.......g',
    'g.aaaaa.g',
    'g.......g',
    'g.aaaaa.g',
    'g.......g',
    'g.aaa...g',
    'ggggggggg',
  ],
  [
    'ggggggggggg',
    'g.........g',
    'g.......w.g',
    'g......ww.g',
    'g.w...ww..g',
    'g.ww.ww...g',
    '.g.www...g.',
    '..g.w...g..',
    '...g...g...',
    '....g.g....',
    '.....g.....',
  ],
  [
    'gggggggggggg',
    'g..........g',
    'g.wwwwwwww.g',
    'g..........g',
    'g.wwwwww...g',
    'g..........g',
    'gggggggggggg',
    '..gg........',
    '..g.........',
  ],
]
const COUNT = 64
const CELL = 0.25
const { abs, min, max, floor, sin, PI } = Math
const ease = (n) => { const k = min(1, max(0, n)); return k * k * (3 - 2 * k) }
const { draw, project } = createCamera(0.5, 0.3, 0.275, [0.26, 0.95, 0.74])
const tones = { g: GREEN, w: PAPER, a: ASH }

// Every shape as COUNT places, read row by row. Smaller shapes double some up.
const layouts = shapes.map((rows) => {
  const cells = rows.flatMap((row, j) => [...row].flatMap((tone, i) => (tone === '.' ? [] : [{ x: (i - (row.length - 1) / 2) * CELL, y: ((rows.length - 1) / 2 - j) * CELL, tone }])))
  return Array.from({ length: COUNT }, (_, n) => cells[floor((n * cells.length) / COUNT)])
})
const blocks = Array.from({ length: COUNT }, (_, n) => ({ x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, seed: hash(n, 9), tone: ASH, glow: 1 }))

const paint = (n, light, p, out) => {
  out.tone = n.tone
  return light * n.glow
}

const MORPH = 0.5 // the part of each step spent turning into its shape
export function drawContact(ctx, w, h, step, k, now) {
  const [from, to] = [layouts[max(0, step - 1)], layouts[step]]
  const m = step ? k / MORPH : 1
  // On the first step a line passes down the app and shows which parts are fine.
  const line = step ? -9 : 1.3 - ease(k / 0.7) * 2.6
  blocks.forEach((n, index) => {
    const [a, b] = [from[index], to[index]]
    const go = ease((m - n.seed * 0.4) / 0.6)
    const away = sin(go * PI)
    const swing = (n.seed - 0.5) * away
    n.x = (a.x + (b.x - a.x) * go) + swing * 0.35
    n.y = (a.y + (b.y - a.y) * go) + swing * 0.35
    n.z = away * (0.1 + n.seed * 0.7) + sin(now * 1.5 + n.x * 1.6 + n.y) * 0.03
    n.x += n.z * 0.546 // coming forward shouldn't also slide it left
    const size = CELL * (0.47 - away * 0.09)
    n.a = size
    n.b = size
    n.c = size
    const tone = go < 0.5 ? a.tone : b.tone
    const unread = !step && n.y < line
    n.tone = unread ? ASH : tones[tone]
    n.glow = abs(n.y - line) < CELL * 0.6 ? 1.35 : tone === 'a' || unread ? 0.62 : 1
    if (!step && tone === 'w' && !unread) {
      n.z += 0.2 * ease((k - 0.55) / 0.2)
      n.glow = 1.1 + 0.15 * sin(now * 5)
    }
  })
  draw(ctx, w, h, blocks, paint)
}

// Where the label for the weak part points.
export const weakPoint = project([0, 2.5 * CELL, 0.2])
