import { dither, GREEN } from './dither.js'

const { sin, cos, abs, min, max } = Math

// Draws dithered blocks from a fixed, straight-on camera above and to one side.
// lights: how bright the right, top and front faces are.
export function createCamera(yaw, pitch, zoom, lights = [0.3, 0.92, 0.56]) {
  const [sy, cy, sp, cp] = [sin(yaw), cos(yaw), sin(pitch), cos(pitch)]
  const project = ([x, y, z]) => {
    const depth = x * sy + z * cy
    return [50 + (x * cy - z * sy) * zoom * 100, 50 - (y * cp - depth * sp) * zoom * 100]
  }

  // blocks: { x, y, z, a, b, c } centre and half sizes. paint(block, light, point, out, face)
  // returns the final light level and may set out.tone. face: 0 right, 1 top, 2 front.
  function draw(ctx, w, h, blocks, paint) {
    const unit = w * zoom
    const [ix, iy, iz] = [1 / (cp * sy), 1 / sp, 1 / (cp * cy)]
    const point = { x: 0, y: 0, z: 0 }
    // Where each block lands on screen, so a dot only tests the few it could touch.
    let [left, right, low, high] = [9, -9, 9, -9]
    for (const n of blocks) {
      n.su = n.x * cy - n.z * sy
      n.sv = n.y * cp - (n.x * sy + n.z * cy) * sp
      n.eu = n.a * cy + n.c * sy
      n.ev = n.b * cp + (n.a * sy + n.c * cy) * sp
      left = min(left, n.su - n.eu)
      right = max(right, n.su + n.eu)
      low = min(low, n.sv - n.ev)
      high = max(high, n.sv + n.ev)
    }
    dither(ctx, w, h, (px, py, out) => {
      const u = (px + 0.5 - w / 2) / unit
      const v = (h / 2 - py - 0.5) / unit
      if (u < left || u > right || v < low || v > high) return 0
      const ox = u * cy - v * sp * sy
      const oy = v * cp
      const oz = -v * sp * cy - u * sy
      let best = -99
      let hit = null
      let face = 0
      for (let i = 0; i < blocks.length; i++) {
        const n = blocks[i]
        if (abs(u - n.su) > n.eu || abs(v - n.sv) > n.ev) continue
        const fx = (n.x + n.a - ox) * ix
        const fy = (n.y + n.b - oy) * iy
        const fz = (n.z + n.c - oz) * iz
        const far = min(fx, fy, fz)
        if (far <= best) continue
        if (far < max((n.x - n.a - ox) * ix, (n.y - n.b - oy) * iy, (n.z - n.c - oz) * iz)) continue
        best = far
        hit = n
        face = far === fy ? 1 : far === fx ? 0 : 2
      }
      if (!hit) return 0
      point.x = ox + best / ix
      point.y = oy + best / iy
      point.z = oz + best / iz
      const ex = hit.a - abs(point.x - hit.x)
      const ey = hit.b - abs(point.y - hit.y)
      const ez = hit.c - abs(point.z - hit.z)
      const edge = face === 1 ? min(ex, ez) : face === 0 ? min(ey, ez) : min(ex, ey)
      out.tone = GREEN
      const light = paint(hit, lights[face], point, out, face)
      return edge < 0.022 ? light * 0.35 : light
    }, null)
  }
  return { draw, project }
}
