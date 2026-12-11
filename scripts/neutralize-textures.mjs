/**
 * Removes the sponsors' marks from the circuit textures: each billboard listed below is
 * repainted as a plain board in its own background colour, with a band of a slightly different
 * tone where the logo was. The circuit's own name and signs (medical centre, welcome boards,
 * marshal posts) are kept: they say where the scene is.
 *
 * Rectangles are fractions of the texture (x, y, width, height), so they hold at any size.
 * Each board keeps the colour of its own edge, so a second pass changes nothing visible.
 *
 *   node scripts/neutralize-textures.mjs [textures dir]
 *
 * Also run at the end of scripts/extract-circuit.mjs.
 */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const px = (x, y, w, h, W, H) => [x / W, y / H, w / W, h / H]

/** Billboards to blank, per texture (base name before `.001_baseColor`). */
export const BILLBOARDS = {
  // Sponsor boards of the start straight and the paddock (measured on the 1024 × 512 texture).
  texts: [
    px(820, 0, 204, 170, 1024, 512), // brewery and fuel brand
    px(812, 170, 212, 84, 1024, 512), // studio
    px(0, 256, 305, 94, 1024, 512), // car leasing
    px(305, 256, 307, 94, 1024, 512), // courier
    px(738, 256, 82, 94, 1024, 512), // small vertical banners
    px(0, 351, 512, 97, 1024, 512), // fuel brand
    px(0, 448, 512, 64, 1024, 512), // soft drink
    px(513, 351, 255, 161, 1024, 512), // tyres
    px(768, 373, 256, 56, 1024, 512), // radio stations
  ],
  // Boards of the newer grandstands (256 × 128).
  texts_new: [
    px(0, 0, 128, 25, 256, 128), // another circuit's name
    px(0, 25, 128, 51, 256, 128), // video game
    px(128, 0, 128, 25, 256, 128), // another circuit's name
    px(128, 25, 128, 27, 256, 128), // energy company
  ],
  // Vertical flags along the track: entirely a brand each.
  flag7: [[0, 0, 1, 1]],
  flag8: [[0, 0, 1, 1]],
  // Logos on the LED ribbon of the grandstands (256 × 16).
  LED_Display: [px(108, 0, 40, 16, 256, 16), px(220, 0, 34, 16, 256, 16)],
}

/**
 * Median colour of a board's own edge (a ring two pixels deep inside the rectangle): the
 * board's background, which a logo rarely touches.
 */
function edgeColour(data, W, x0, y0, x1, y1) {
  const samples = [[], [], []]
  const depth = Math.max(1, Math.min(2, Math.floor((x1 - x0) / 4), Math.floor((y1 - y0) / 4)))
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const ring = x < x0 + depth || x >= x1 - depth || y < y0 + depth || y >= y1 - depth
      if (!ring) continue
      const i = (y * W + x) * 3
      for (let c = 0; c < 3; c++) samples[c].push(data[i + c])
    }
  }
  return samples.map((s) => {
    s.sort((p, q) => p - q)
    return s[Math.floor(s.length / 2)]
  })
}

async function neutralize(file, boards) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  for (const [fx, fy, fw, fh] of boards) {
    const x0 = Math.round(fx * W)
    const y0 = Math.round(fy * H)
    const x1 = Math.min(W, Math.round((fx + fw) * W))
    const y1 = Math.min(H, Math.round((fy + fh) * H))
    const base = edgeColour(data, W, x0, y0, x1, y1)
    // A plain board; where the logo was, a band a little darker (or lighter on dark boards).
    const light = base[0] + base[1] + base[2] > 3 * 110
    const band = base.map((v) => Math.round(light ? v * 0.86 : v + (255 - v) * 0.12))
    const wide = x1 - x0 >= y1 - y0
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const u = wide ? (y - y0) / (y1 - y0) : (x - x0) / (x1 - x0)
        const v = wide ? (x - x0) / (x1 - x0) : (y - y0) / (y1 - y0)
        const inBand = u > 0.38 && u < 0.62 && v > 0.12 && v < 0.88
        const colour = inBand ? band : base
        const i = (y * W + x) * 3
        data[i] = colour[0]
        data[i + 1] = colour[1]
        data[i + 2] = colour[2]
      }
    }
  }
  const out = await sharp(data, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toBuffer()
  await sharp(out).toFile(file)
}

export async function neutralizeTextures(dir) {
  const files = readdirSync(dir)
  for (const [name, boards] of Object.entries(BILLBOARDS)) {
    const file = files.find((f) => f.startsWith(`${name}.`) && f.includes('baseColor'))
    if (!file) continue
    await neutralize(join(dir, file), boards)
    console.log(`neutralized ${file}: ${boards.length} board(s)`)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await neutralizeTextures(process.argv[2] ?? 'public/assets/circuit/textures')
}
