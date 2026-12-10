/**
 * Cuts a zone out of a downloaded circuit model (glTF) and optimises it for the web.
 *
 *   node scripts/extract-circuit.mjs <source/scene.gltf> <zone>
 *
 * The zone is re-centred on a reference point of the track (origin on the racing surface) and
 * turned so that the direction of travel is +Z, the convention used by the car models.
 * Output: public/assets/circuit/<zone>.glb. The source model is not committed: see CREDITS.md.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import {
  clearNodeTransform,
  compactPrimitive,
  dedup,
  flatten,
  join,
  meshopt,
  prune,
  simplify,
  textureCompress,
  transformPrimitive,
  weld,
} from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

/**
 * Zones, in the source model's world space (metres, Y up).
 * `anchor`: a point above the track (here the start light panel), projected down onto it.
 * `along` / `across`: extent kept, in metres, in the direction of travel and sideways.
 * `drop`: materials left out (distant scenery the zone does not need).
 */
const ZONES = {
  'spa-start': {
    anchor: [-322.1, 26.5, -746.5],
    along: [-300, 130],
    across: [-120, 120],
    drop: [/^top-ext/, /^road-ext-tile/, /^treesline/, /^water/, /^grass-ext-shad/, /^Null/],
  },
}

const [source, zoneId] = process.argv.slice(2)
const zone = ZONES[zoneId]
if (!source || !zone) {
  console.error(`Usage: node scripts/extract-circuit.mjs <scene.gltf> <${Object.keys(ZONES).join('|')}>`)
  process.exit(1)
}

await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(source)
const root = doc.getRoot()

// 1. Bake every node transform into its geometry: positions are now world positions.
await doc.transform(flatten())
for (const node of root.listNodes()) clearNodeTransform(node)

const name = (prim) => prim.getMaterial()?.getName() ?? ''
const primitives = () => root.listMeshes().flatMap((mesh) => mesh.listPrimitives().map((prim) => ({ mesh, prim })))
const triangles = (prim) => {
  const indices = prim.getIndices()
  const count = indices ? indices.getCount() : prim.getAttribute('POSITION').getCount()
  return { count, at: (i) => (indices ? indices.getScalar(i) : i) }
}

for (const { mesh, prim } of primitives()) {
  if (zone.drop.some((re) => re.test(name(prim)))) {
    mesh.removePrimitive(prim)
    prim.dispose()
  }
}

// 2. Frame of the zone: origin on the asphalt under the anchor, +Z along the direction of travel.
//    The track direction is the main axis of the asphalt around the anchor (2D principal component).
const [ax, , az] = zone.anchor
const near = []
for (const { prim } of primitives()) {
  if (!/^asph(\.|_new)/.test(name(prim))) continue
  const pos = prim.getAttribute('POSITION')
  const { count, at } = triangles(prim)
  const a = [0, 0, 0]
  for (let t = 0; t < count; t += 3) {
    let cx = 0
    let cy = 0
    let cz = 0
    for (let k = 0; k < 3; k++) {
      pos.getElement(at(t + k), a)
      cx += a[0] / 3
      cy += a[1] / 3
      cz += a[2] / 3
    }
    if (Math.hypot(cx - ax, cz - az) < 70) near.push([cx, cy, cz])
  }
}
if (near.length < 10) throw new Error('No asphalt around the anchor')
const mx = near.reduce((s, p) => s + p[0], 0) / near.length
const mz = near.reduce((s, p) => s + p[2], 0) / near.length
let sxx = 0
let sxz = 0
let szz = 0
for (const [x, , z] of near) {
  sxx += (x - mx) ** 2
  sxz += (x - mx) * (z - mz)
  szz += (z - mz) ** 2
}
const angle = 0.5 * Math.atan2(2 * sxz, sxx - szz)
let dir = [Math.cos(angle), Math.sin(angle)]
// Direction of travel on the Spa start straight: from the Bus Stop towards La Source (-Z in the source).
if (dir[1] > 0) dir = [-dir[0], -dir[1]]
const groundY = near.filter((p) => Math.hypot(p[0] - ax, p[2] - az) < 12).sort((p, q) => p[1] - q[1])
const originY = groundY.length ? groundY[Math.floor(groundY.length / 2)][1] : zone.anchor[1] - 6.5
// Rotation around Y taking `dir` (x, z) to +Z, then translation to the origin.
const yaw = Math.atan2(dir[0], dir[1])
const c = Math.cos(-yaw)
const s = Math.sin(-yaw)
const toZone = (x, y, z) => {
  const dx = x - ax
  const dz = z - az
  return [c * dx + s * dz, y - originY, -s * dx + c * dz]
}
console.log(`origin (${ax}, ${originY.toFixed(2)}, ${az}), track heading ${((yaw * 180) / Math.PI).toFixed(1)}°`)

// 3. Keep the triangles touching the zone; move what is kept into the zone's frame.
const matrix = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -(c * ax + s * az), -originY, -(-s * ax + c * az), 1]
let kept = 0
for (const { mesh, prim } of primitives()) {
  const pos = prim.getAttribute('POSITION')
  const { count, at } = triangles(prim)
  const keep = []
  const a = [0, 0, 0]
  for (let t = 0; t < count; t += 3) {
    let inside = false
    for (let k = 0; k < 3 && !inside; k++) {
      pos.getElement(at(t + k), a)
      const [x, , z] = toZone(a[0], a[1], a[2])
      inside = z >= zone.along[0] && z <= zone.along[1] && x >= zone.across[0] && x <= zone.across[1]
    }
    if (inside) keep.push(at(t), at(t + 1), at(t + 2))
  }
  if (keep.length === 0) {
    mesh.removePrimitive(prim)
    prim.dispose()
    continue
  }
  const indices = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(root.listBuffers()[0])
  prim.setIndices(indices)
  compactPrimitive(prim)
  transformPrimitive(prim, matrix)
  kept += keep.length / 3
}
console.log(`kept ${Math.round(kept).toLocaleString('en')} triangles`)

// 4. Optimise like the cars, with smaller textures: scenery is never seen as close.
await doc.transform(
  prune(),
  dedup(),
  join({ keepNamed: false }),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.0002 }),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
doc.createExtension(EXTMeshoptCompression).setRequired(true)

mkdirSync('public/assets/circuit', { recursive: true })
const out = `public/assets/circuit/${zoneId}.glb`
await io.write(out, doc)
const tris = root
  .listMeshes()
  .flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
console.log(`${out}: ${Math.round(tris).toLocaleString('en')} triangles`)
