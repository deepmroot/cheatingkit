// Shared ordered-dither painter. Scenes return a light level and set `tone`,
// so every picture on the site uses the same dots and the same palette.
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((n) => (n + 0.5) / 64)

export const INK = [12, 12, 12]
export const STEEL = [72, 72, 72]
export const ASH = [140, 140, 140]
export const PAPER = [250, 250, 250]
export const GREEN = [84, 212, 131]

export const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

// shade(x, y, out) returns 0..1 and may set out.tone. Pass background null for
// transparent gaps.
export function dither(ctx, w, h, shade, background = INK) {
  const image = ctx.createImageData(w, h)
  const { data } = image
  const out = { tone: PAPER }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out.tone = PAPER
      const on = shade(x, y, out) > BAYER[(y & 7) * 8 + (x & 7)]
      const tone = on ? out.tone : background
      if (!tone) continue
      const i = (y * w + x) * 4
      data[i] = tone[0]
      data[i + 1] = tone[1]
      data[i + 2] = tone[2]
      data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}
