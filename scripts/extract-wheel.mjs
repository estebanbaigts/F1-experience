/**
 * Takes one spare wheel out of the "F1 Pit Garage – Free Scene" model (xabokhlo), for the wheel
 * stacks of the act I garage. The scene's wheels come from "F1 TYRES PACK 2022" (zordew).
 *
 *   node scripts/extract-wheel.mjs <source.glb>
 *
 * The scene stacks nine identical 18-inch front wheels. This keeps the bottom one of the first
 * stack: rim, tyre and the hub ring. Its brake and its wheel nut go (a spare wheel has neither),
 * and so does the rest of the scene. The tyre's maker marking ("PIRELLI", "P ZERO") is painted
 * out of its colour and gloss textures: each sidewall keeps a plain yellow stripe, the medium
 * compound's colour. The tyre's normal and roughness maps are flat, so they are replaced by plain
 * values.
 *
 * Output: public/assets/box/wheel.glb, standing on y = 0 with its axis on the Y axis (lying flat).
 * The source model is not committed: see CREDITS.md.
 */
import { mkdirSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, getBounds, meshopt, prune, simplifyPrimitive, textureCompress, transformMesh, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [source] = process.argv.slice(2)
if (!source) {
  console.error('Usage: node scripts/extract-wheel.mjs <source.glb>')
  process.exit(1)
}

/** The source's material names for the parts kept, and the names they get here. */
const PARTS = { FRONT_RIM: 'wheel-rim', material: 'wheel-hub', 'MEDIUM_TYRE.001': 'wheel-tyre' }
/** Texel columns of the tyre texture holding each sidewall's stripe and lettering. */
const SIDEWALL_BANDS = [
  [60, 160],
  [310, 410],
]
/** A texture row where both stripes run clear of any lettering. */
const CLEAN_ROW = 75

await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(source)
const root = doc.getRoot()

const centre = (node) => {
  const b = getBounds(node)
  return b.min.map((v, k) => (v + b.max[k]) / 2)
}
const materialOf = (node) => node.getMesh()?.listPrimitives()[0]?.getMaterial()?.getName()

// --- The bottom wheel of the first stack: its rim, then the parts sitting around the same centre.
const rims = root.listNodes().filter((n) => materialOf(n) === 'FRONT_RIM')
if (!rims.length) throw new Error(`${source}: no FRONT_RIM mesh, is this the F1 Pit Garage scene?`)
const rim = rims.map((node) => ({ node, c: centre(node) })).sort((a, b) => a.c[1] - b.c[1] || a.c[0] - b.c[0])[0]
const parts = root.listNodes().filter((n) => {
  if (!(materialOf(n) in PARTS)) return false
  const c = centre(n)
  return Math.hypot(c[0] - rim.c[0], c[1] - rim.c[1], c[2] - rim.c[2]) < 0.15
})
const found = new Set(parts.map(materialOf))
for (const name of Object.keys(PARTS)) if (!found.has(name)) throw new Error(`${source}: wheel part ${name} not found`)

// --- A scene of its own: the parts with their placement baked in, everything else dropped.
const scene = doc.createScene('wheel')
const kept = new Set()
for (const part of parts) {
  const mesh = part.getMesh()
  transformMesh(mesh, part.getWorldMatrix())
  const node = doc.createNode(PARTS[materialOf(part)]).setMesh(mesh.setName(PARTS[materialOf(part)]))
  scene.addChild(node)
  kept.add(node)
}
for (const node of root.listNodes()) if (!kept.has(node)) node.dispose()
for (const other of root.listScenes()) if (other !== scene) other.dispose()
root.setDefaultScene(scene)

// Axis on Y, standing on the floor.
const b = getBounds(scene)
const shift = [-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]
const translate = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...shift, 1]
for (const node of kept) transformMesh(node.getMesh(), translate)

// --- Materials: plain names, and the tyre without its flat maps and spare attributes.
for (const node of kept) {
  for (const prim of node.getMesh().listPrimitives()) {
    const material = prim.getMaterial()
    const name = PARTS[material.getName()] ?? material.getName()
    material.setName(name)
    if (name !== 'wheel-tyre') continue
    const mr = material.getMetallicRoughnessTexture()
    if (mr) {
      const { data } = await sharp(Buffer.from(mr.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true })
      material.setRoughnessFactor(material.getRoughnessFactor() * (data[1] / 255))
      material.setMetallicFactor(material.getMetallicFactor() * (data[2] / 255))
      material.setMetallicRoughnessTexture(null)
    }
    material.setNormalTexture(null)
    for (const semantic of ['TANGENT', 'TEXCOORD_1', 'TEXCOORD_2', 'TEXCOORD_3']) {
      const accessor = prim.getAttribute(semantic)
      if (accessor) prim.setAttribute(semantic, null)
    }
    const specular = material.getExtension('KHR_materials_specular')
    await paintOutMarking(material.getBaseColorTexture(), 'wheel-tyre')
    if (specular?.getSpecularTexture()) await paintOutMarking(specular.getSpecularTexture(), 'wheel-tyre-gloss')
    if (specular?.getSpecularColorTexture()) await paintOutMarking(specular.getSpecularColorTexture(), 'wheel-tyre-gloss-colour')
  }
}

/** Each sidewall band of a tyre texture becomes a copy of a clean row: a stripe all the way round. */
async function paintOutMarking(texture, name) {
  const { data, info } = await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const row = (y) => y * info.width * 4
  for (const [from, to] of SIDEWALL_BANDS) {
    const clean = data.subarray(row(CLEAN_ROW) + from * 4, row(CLEAN_ROW) + to * 4)
    for (let y = 0; y < info.height; y++) if (y !== CLEAN_ROW) data.set(clean, row(y) + from * 4)
  }
  texture.setImage(new Uint8Array(await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer()))
  texture.setMimeType('image/png')
  texture.setURI(`${name}.png`)
}

// The dropped parts' textures stay referenced by their orphaned material extensions, which prune()
// does not follow: keep only what the wheel's own materials use.
const used = new Set()
for (const node of kept) {
  for (const prim of node.getMesh().listPrimitives()) {
    const material = prim.getMaterial()
    const specular = material.getExtension('KHR_materials_specular')
    for (const t of [material.getBaseColorTexture(), material.getEmissiveTexture(), material.getOcclusionTexture(), specular?.getSpecularTexture(), specular?.getSpecularColorTexture()]) if (t) used.add(t)
    for (const extension of material.listExtensions()) if (extension !== specular) material.setExtension(extension.extensionName, null)
  }
}
for (const texture of root.listTextures()) if (!used.has(texture)) texture.dispose()

/**
 * How far each part is simplified (error relative to the wheel's size). The stacks are seen across
 * the garage, never in close-up, but the tyre's outline is a circle: it keeps more of its edges.
 */
const DETAIL = { 'wheel-rim': { ratio: 0.1, error: 0.003 }, 'wheel-hub': { ratio: 0.15, error: 0.003 }, 'wheel-tyre': { ratio: 0.5, error: 0.0008 } }
await doc.transform(dedup(), weld())
for (const node of kept) {
  for (const prim of node.getMesh().listPrimitives()) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ...DETAIL[node.getName()] })
}
await doc.transform(
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 90 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
doc.createExtension(EXTMeshoptCompression).setRequired(true)

mkdirSync('public/assets/box', { recursive: true })
const file = 'public/assets/box/wheel.glb'
await io.write(file, doc)
const size = getBounds(scene)
const tris = root
  .listMeshes()
  .flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices()?.getCount() ?? 0) / 3, 0)
console.log(
  `${file}: ${Math.round(tris).toLocaleString('en')} triangles, ${(size.max[0] - size.min[0]).toFixed(3)} m across, ${(size.max[1] - size.min[1]).toFixed(3)} m high`,
)
