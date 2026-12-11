/**
 * Prepares a scanned, rigged character (Renderpeople rig, glTF) for the garage crew.
 *
 *   node scripts/optimize-crew.mjs <source.glb> <name>
 *
 * Besides the usual slimming (simplified mesh, WebP textures, meshopt), it bakes a garment mask
 * into the alpha channel of the colour texture, so the site can dress everyone in their team's
 * kit: alpha 1/3 = top, 2/3 = trousers and shoes, 1 = left as scanned (skin, hair, hands, head). No
 * code is 0: decoders and resizers may drop the colour of fully transparent texels.
 * Garment texels are turned into a grey shade (their folds, centred on 0.5 in linear light) that
 * the site multiplies by the kit colour. A texel's garment is chosen from where its triangle sits
 * on the body in the bind pose; around the waist, where a shirt may hang over the trousers, from
 * which of the two garments its scanned colour matches. Bare skin is kept by its colour.
 *
 * Output: public/assets/crew/<name>.glb. Source models are not committed: see CREDITS.md.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { Matrix4, Quaternion, Vector3 } from 'three'

const [source, name] = process.argv.slice(2)
if (!source || !name || !/^[a-z0-9-]+$/.test(name)) {
  console.error('Usage: node scripts/optimize-crew.mjs <source.glb> <name>')
  process.exit(1)
}

const KEEP = 0
const TOP = 1
const BOTTOM = 2
const NONE = 255
const ALPHA = [255, 85, 170]

await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(source)
const root = doc.getRoot()

// The character is played by the site's own activities: the sample animation goes.
for (const animation of root.listAnimations()) {
  // Its samplers would otherwise keep their keyframe accessors alive through prune().
  for (const sampler of animation.listSamplers()) sampler.dispose()
  for (const channel of animation.listChannels()) channel.dispose()
  animation.dispose()
}

const skin = root.listSkins()[0]
const prim = root.listMeshes()[0]?.listPrimitives()[0]
const material = prim?.getMaterial()
const colour = material?.getBaseColorTexture()
if (!skin || !prim || !material || !colour) throw new Error(`${source}: expected one skinned mesh with a colour texture`)

/**
 * The joints' nodes must hold the bind pose: the site poses the skeleton from them. The animated
 * samples store the first frame of their animation there instead, and once the mesh is quantized
 * (meshopt) the inverse bind matrices no longer give the bind pose in the body's own units. So the
 * bind pose is read now, from the source's inverse bind matrices, and written into the nodes.
 */
{
  const worldOf = (node) => {
    const m = new Matrix4()
    for (let n = node; n; n = n.getParentNode()) m.premultiply(new Matrix4().fromArray(n.getMatrix()))
    return m
  }
  const joints = skin.listJoints()
  const bind = new Map(joints.map((j, k) => [j, new Matrix4().fromArray(skin.getInverseBindMatrices().getElement(k, [])).invert()]))
  const t = new Vector3()
  const r = new Quaternion()
  const sc = new Vector3()
  for (const joint of joints) {
    const parent = joint.getParentNode()
    const parentWorld = parent ? (bind.get(parent) ?? worldOf(parent)) : new Matrix4()
    new Matrix4().copy(parentWorld).invert().multiply(bind.get(joint)).decompose(t, r, sc)
    joint.setTranslation(t.toArray()).setRotation(r.toArray()).setScale(sc.toArray())
  }
}

/** Bind-pose position of a joint (translation of the inverse of its inverse bind matrix), centimetres. */
function jointAt(pattern) {
  const k = skin.listJoints().findIndex((j) => pattern.test(j.getName()))
  if (k < 0) throw new Error(`${source}: no joint matches ${pattern}`)
  const m = skin.getInverseBindMatrices().getElement(k, [])
  const [a, b, c, , d, e, f, , g, h, i, , tx, ty, tz] = m
  const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)
  const r = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map((v) => v / det)
  return [-(r[0] * tx + r[3] * ty + r[6] * tz), -(r[1] * tx + r[4] * ty + r[7] * tz), -(r[2] * tx + r[5] * ty + r[8] * tz)]
}
const hip = jointAt(/(^|_)hip_\d+$/)
const neck = jointAt(/(^|_)neck_\d+$/)
const foot = jointAt(/(^|_)foot_l_\d+$/)
const arms = ['l', 'r'].map((s) => ({ elbow: jointAt(new RegExp(`(^|_)lowerarm_${s}_\\d+$`)), hand: jointAt(new RegExp(`(^|_)hand_${s}_\\d+$`)) }))

/** Which part of the outfit a point of the body (bind pose, cm) belongs to. */
function regionOf([x, y, z]) {
  for (const { elbow, hand } of arms) {
    const ax = hand[0] - elbow[0], ay = hand[1] - elbow[1], az = hand[2] - elbow[2]
    const px = x - elbow[0], py = y - elbow[1], pz = z - elbow[2]
    const len2 = ax * ax + ay * ay + az * az
    const t = (px * ax + py * ay + pz * az) / len2
    const off = Math.hypot(px - t * ax, py - t * ay, pz - t * az)
    if (t > 0.9 && off < 14) return KEEP
  }
  // The head: above the neck, close to the body's axis (in a T pose the arms are at neck height).
  if (y > neck[1] + 1 && Math.hypot(x - neck[0], z - neck[2]) < 16) return KEEP
  // Shoes go with the trousers: a crew wears dark work shoes, not the scan's sneakers or flats.
  return y < hip[1] + 4 ? BOTTOM : TOP
}

// --- Every triangle's part of the outfit, from where it sits and, around the waist, its colour.
const { data: pixels, info } = await sharp(Buffer.from(colour.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
const label = new Uint8Array(W * H).fill(NONE)
const pos = prim.getAttribute('POSITION')
const uv = prim.getAttribute('TEXCOORD_0')
const idx = prim.getIndices()
const count = idx ? idx.getCount() : pos.getCount()
const triangles = count / 3
const corners = (f, P, T) => {
  for (let k = 0; k < 3; k++) {
    const v = idx ? idx.getScalar(f * 3 + k) : f * 3 + k
    pos.getElement(v, P[k])
    uv.getElement(v, T[k])
  }
}
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
function isSkin(r, g, b) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const s = max === 0 ? 0 : (max - min) / max
  // Cream and beige fabrics are warm too, but paler and less red than skin.
  if (max < 0.16 || s < 0.22 || s > 0.8 || r - b < 0.12) return false
  let h = 0
  if (max === r) h = ((g - b) / (max - min) + 6) % 6
  else if (max === g) h = (b - r) / (max - min) + 2
  else h = (r - g) / (max - min) + 4
  h *= 60
  return h < 45 || h > 345
}
/** Oklab of a linear sRGB colour: distances in it follow how different two colours look. */
function oklab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

const region = new Uint8Array(triangles)
const height = new Float32Array(triangles)
const lab = new Float32Array(triangles * 3)
const skinned = new Uint8Array(triangles)
{
  const P = [[], [], []]
  const T = [[], [], []]
  // The triangle's centre and three points between it and its corners.
  const samples = [[1 / 3, 1 / 3], [2 / 3, 1 / 6], [1 / 6, 2 / 3], [1 / 6, 1 / 6]]
  for (let f = 0; f < triangles; f++) {
    corners(f, P, T)
    const centre = [0, 1, 2].map((a) => (P[0][a] + P[1][a] + P[2][a]) / 3)
    region[f] = regionOf(centre)
    height[f] = centre[1]
    let r = 0, g = 0, b = 0
    for (const [u, v] of samples) {
      const x = Math.min(W - 1, Math.max(0, Math.floor((T[0][0] * (1 - u - v) + T[1][0] * u + T[2][0] * v) * W)))
      const y = Math.min(H - 1, Math.max(0, Math.floor((T[0][1] * (1 - u - v) + T[1][1] * u + T[2][1] * v) * H)))
      const i = (y * W + x) * 4
      r += pixels[i] / 255 / samples.length
      g += pixels[i + 1] / 255 / samples.length
      b += pixels[i + 2] / 255 / samples.length
    }
    skinned[f] = isSkin(r, g, b) ? 1 : 0
    lab.set(oklab(toLinear(r), toLinear(g), toLinear(b)), f * 3)
  }
}

/**
 * Around the waist, height alone cuts a long shirt in two. There, a triangle takes the garment
 * whose colour it is closest to: the top's colours are learnt on the chest, the trousers' on the
 * thighs. This is only done when those two sets of colours tell the garments apart (a dark shirt
 * over dark trousers does not); otherwise, each piece of fabric takes its main garment (below).
 */
const WAIST = hip[1] + 4
const BAND = 20
let byColour = false
{
  const model = (pick) => {
    const mean = [0, 0, 0]
    const sq = [0, 0, 0]
    let n = 0
    for (let f = 0; f < triangles; f++) {
      if (!pick(f) || skinned[f]) continue
      for (let c = 0; c < 3; c++) {
        mean[c] += lab[f * 3 + c]
        sq[c] += lab[f * 3 + c] ** 2
      }
      n++
    }
    if (n < 50) return null
    for (let c = 0; c < 3; c++) {
      mean[c] /= n
      sq[c] = Math.max(Math.sqrt(Math.max(sq[c] / n - mean[c] ** 2, 0)), 0.015)
    }
    return { mean, spread: sq }
  }
  const chest = (f) => region[f] === TOP && height[f] > WAIST + BAND && height[f] < neck[1] - 8
  const thigh = (f) => region[f] === BOTTOM && height[f] < WAIST - BAND && height[f] > foot[1] + 30
  const top = model(chest)
  const bottom = model(thigh)
  const distance = (f, m) => {
    let d = 0
    for (let c = 0; c < 3; c++) d += ((lab[f * 3 + c] - m.mean[c]) / m.spread[c]) ** 2
    return d
  }
  const closer = (f) => (distance(f, top) < distance(f, bottom) ? TOP : BOTTOM)
  if (top && bottom) {
    let right = 0
    let total = 0
    for (let f = 0; f < triangles; f++) {
      if (skinned[f] || !(chest(f) || thigh(f))) continue
      total++
      if (closer(f) === region[f]) right++
    }
    byColour = right / total > 0.9
    if (byColour) {
      for (let f = 0; f < triangles; f++) {
        if ((region[f] === TOP || region[f] === BOTTOM) && !skinned[f] && Math.abs(height[f] - WAIST) < BAND) region[f] = closer(f)
      }
    }
    console.log(`${name}: chest and thighs told apart by colour for ${((100 * right) / total).toFixed(0)} % of their triangles${byColour ? '' : ', waist left to height'}`)
  }
}

// --- Rasterise the triangles in texture space, labelled with their part of the outfit.
const P = [[], [], []]
const T = [[], [], []]
for (let f = 0; f < triangles; f++) {
  corners(f, P, T)
  const xs = T.map((t) => t[0] * W)
  const ys = T.map((t) => t[1] * H)
  const area = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0])
  if (Math.abs(area) < 1e-9) continue
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1)
  const x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)) + 1)
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1)
  const y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)) + 1)
  // A little beyond each edge, so that neighbouring triangles leave no gap between them.
  const pad = 1.2 / Math.sqrt(Math.abs(area))
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const cx = px + 0.5, cy = py + 0.5
      const w0 = ((xs[1] - cx) * (ys[2] - cy) - (xs[2] - cx) * (ys[1] - cy)) / area
      const w1 = ((xs[2] - cx) * (ys[0] - cy) - (xs[0] - cx) * (ys[2] - cy)) / area
      const w2 = 1 - w0 - w1
      if (w0 < -pad || w1 < -pad || w2 < -pad) continue
      const at = py * W + px
      // Where triangles of two parts meet, the garment wins over what is left as scanned.
      if (label[at] === NONE || label[at] === KEEP) label[at] = region[f]
    }
  }
}

// --- One piece of fabric, one garment: a blouse hanging below the waist or the waistband of a pair
// of jeans would otherwise change colour at the waist line. Each connected piece of the texture
// takes its main garment, unless it is shared evenly (two pieces packed edge to edge). Only when
// the waist could not be found by colour: the scan's pieces are not cut along the garments.
if (!byColour) {
  const seen = new Uint8Array(W * H)
  const stack = []
  const piece = []
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || label[start] === NONE) continue
    piece.length = 0
    stack.push(start)
    seen[start] = 1
    let top = 0
    let bottom = 0
    while (stack.length) {
      const i = stack.pop()
      piece.push(i)
      if (label[i] === TOP) top++
      else if (label[i] === BOTTOM) bottom++
      const x = i % W
      for (const n of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W]) {
        if (n < 0 || seen[n] || label[n] === NONE) continue
        seen[n] = 1
        stack.push(n)
      }
    }
    const minority = Math.min(top, bottom) / Math.max(top + bottom, 1)
    if (minority === 0 || minority > 0.45) continue
    const main = top > bottom ? TOP : BOTTOM
    for (const i of piece) if (label[i] === TOP || label[i] === BOTTOM) label[i] = main
  }
}

// --- Keep bare skin and hair (warm, saturated texels) as scanned.
const lum = new Float32Array(W * H)
const sums = [0, 0, 0]
const counts = [0, 0, 0]
const covered = [0, 0, 0]
for (let i = 0; i < W * H; i++) {
  if (label[i] !== TOP && label[i] !== BOTTOM) continue
  const r = pixels[i * 4] / 255, g = pixels[i * 4 + 1] / 255, b = pixels[i * 4 + 2] / 255
  // Only tops leave skin bare (arms, neckline). Below the waist, a warm patch is a label or a
  // belt, dyed with the rest; bare ankles and feet go dark like the shoes.
  if (label[i] === TOP && isSkin(r, g, b)) {
    label[i] = KEEP
    continue
  }
  const l = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
  lum[i] = l
  covered[label[i]]++
  // Near-black seams and shadows say nothing about the fabric's brightness.
  if (l > 0.02) {
    sums[label[i]] += l
    counts[label[i]]++
  }
}
const scale = [0, 1, 2].map((k) => (counts[k] ? 0.5 / (sums[k] / counts[k]) : 1))

// --- Write the shade and the mask, then fill the empty background with the nearest piece: the
// smaller mip levels average texels far beyond a piece's edge, and the scanned background (a light
// grey pattern) would show as dots along every seam and hem.
const out = Buffer.from(pixels)
for (let i = 0; i < W * H; i++) {
  if (label[i] === TOP || label[i] === BOTTOM) {
    const g = Math.round(toSrgb(Math.min(lum[i] * scale[label[i]], 1)) * 255)
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = g
    out[i * 4 + 3] = ALPHA[label[i]]
  } else out[i * 4 + 3] = 255
}
{
  const queue = new Int32Array(W * H)
  let head = 0
  let tail = 0
  for (let i = 0; i < W * H; i++) if (label[i] !== NONE) queue[tail++] = i
  while (head < tail) {
    const i = queue[head++]
    const x = i % W
    for (const n of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W < W * H ? i + W : -1, i - W]) {
      if (n < 0 || label[n] !== NONE) continue
      label[n] = label[i]
      for (let c = 0; c < 4; c++) out[n * 4 + c] = out[i * 4 + c]
      queue[tail++] = n
    }
  }
}
colour.setImage(new Uint8Array(await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer()))
colour.setMimeType('image/png')
colour.setURI(`${name}-colour.png`)

await doc.transform(
  dedup(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.0008 }),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^baseColorTexture$/, resize: [1024, 1024], quality: 88 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^normalTexture$/, resize: [512, 512], quality: 85 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
doc.createExtension(EXTMeshoptCompression).setRequired(true)

const file = `public/assets/crew/${name}.glb`
await io.write(file, doc)
const tris = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? 0) / 3, 0)
const share = (k) => ((100 * covered[k]) / (W * H)).toFixed(1)
console.log(`${file}: ${Math.round(tris).toLocaleString('en')} triangles, top ${share(TOP)} % of the texture, trousers ${share(BOTTOM)} %`)
