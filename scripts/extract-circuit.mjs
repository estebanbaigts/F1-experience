/**
 * Cuts the circuit model (glTF, see CREDITS.md) into zones and optimises them for the web.
 *
 *   node scripts/extract-circuit.mjs <source/scene.gltf> [zone ...]     (no zone: all of them)
 *
 * Every zone is in the grid's frame (`scripts/lib/spa.mjs`): a scene combines several zones
 * without any transform, and the track data (`src/scenes/race/data/spa-track.json`) lines up
 * with all of them. The zones tile the circuit: no triangle is in two zones.
 *
 * Output: public/assets/circuit/<zone>.gltf and <zone>.bin. Textures are shared between zones
 * (public/assets/circuit/textures/), so the browser loads each of them once.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import {
  cloneDocument,
  compactPrimitive,
  dedup,
  join,
  meshopt,
  prune,
  simplify,
  textureCompress,
  transformPrimitive,
  weld,
} from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { computeFrame, materialName, primitivesOf, readFlattened, trianglesOf } from './lib/spa.mjs'
import { neutralizeTextures } from './neutralize-textures.mjs'

/**
 * The start-finish straight is a box in the grid frame (x across, z along, metres): gantry,
 * grid, pit building and main grandstand. The other zones run along the lap, between two
 * distances measured on the centre line from the start line (metres), and keep what lies
 * within REACH of the track; the start box is left out of them.
 */
const START_BOX = { along: [-300, 130], across: [-120, 120] }
const ZONES = {
  'spa-start': { box: START_BOX },
  /** The run to La Source, the hairpin, and the descent towards Eau Rouge. */
  'la-source': { span: [100, 760] },
  /** Eau Rouge, Raidillon, and the top of the hill. */
  raidillon: { span: [760, 1500] },
  /** The Kemmel straight. */
  kemmel: { span: [1500, 2150] },
  /** Les Combes, Malmedy, and the run down to Rivage. */
  'les-combes': { span: [2150, 2800] },
  /** Rivage, and the run through the forest to Pouhon. */
  rivage: { span: [2800, 3500] },
  /** Pouhon's long double left, then Fagnes. */
  pouhon: { span: [3500, 4450] },
  /** Campus, Stavelot, and the long curves towards Blanchimont. */
  stavelot: { span: [4450, 5700] },
  /** Blanchimont, at full throttle. */
  blanchimont: { span: [5700, 6300] },
  /** The Bus Stop chicane and the run to the line. */
  'bus-stop': { span: [6300, 7000] },
}
const REACH = 170
/** Distant scenery: horizon terrain and tree lines, big triangles reaching far beyond the zones. */
const DROP = [/^top-ext/, /^road-ext-tile/, /^treesline/, /^water/, /^grass-ext-shad/, /^Null/]

const TRACK = JSON.parse(readFileSync(new URL('../src/scenes/race/data/spa-track.json', import.meta.url), 'utf8'))

const [source, ...requested] = process.argv.slice(2)
const ids = requested.length ? requested : Object.keys(ZONES)
if (!source || ids.some((id) => !ZONES[id])) {
  console.error(`Usage: node scripts/extract-circuit.mjs <scene.gltf> [${Object.keys(ZONES).join('|')} ...]`)
  process.exit(1)
}

/**
 * Nearest centre-line point of every 4 m cell around the track: its distance and its index.
 * A triangle belongs to the zone of its centroid, and is kept if a vertex is within REACH.
 */
function nearestTable(points) {
  const RES = 4
  const RADIUS = REACH + 120
  let minX = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxZ = -Infinity
  for (const [x, , z] of points) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
  }
  minX -= RADIUS
  minZ -= RADIUS
  const width = Math.ceil((maxX + RADIUS - minX) / RES)
  const height = Math.ceil((maxZ + RADIUS - minZ) / RES)
  const distance = new Float32Array(width * height).fill(Infinity)
  const index = new Int32Array(width * height).fill(-1)
  const r = Math.ceil(RADIUS / RES)
  points.forEach(([x, , z], k) => {
    const ci = Math.floor((x - minX) / RES)
    const cj = Math.floor((z - minZ) / RES)
    for (let j = Math.max(0, cj - r); j <= Math.min(height - 1, cj + r); j++) {
      for (let i = Math.max(0, ci - r); i <= Math.min(width - 1, ci + r); i++) {
        const d = Math.hypot(minX + (i + 0.5) * RES - x, minZ + (j + 0.5) * RES - z)
        const cell = j * width + i
        if (d < distance[cell]) {
          distance[cell] = d
          index[cell] = k
        }
      }
    }
  })
  return (x, z) => {
    const i = Math.floor((x - minX) / RES)
    const j = Math.floor((z - minZ) / RES)
    if (i < 0 || j < 0 || i >= width || j >= height) return { distance: Infinity, s: -1 }
    const cell = j * width + i
    return { distance: distance[cell], s: index[cell] < 0 ? -1 : index[cell] * TRACK.step }
  }
}

const inBox = ([x, , z], box) => z >= box.along[0] && z <= box.along[1] && x >= box.across[0] && x <= box.across[1]
const inSpan = (s, [a, b]) => s >= a && s < b

await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const base = await readFlattened(source, io)
for (const { mesh, prim } of primitivesOf(base)) {
  if (DROP.some((re) => re.test(materialName(prim)))) {
    mesh.removePrimitive(prim)
    prim.dispose()
  }
}
const frame = computeFrame(base)
console.log(`frame: origin y ${frame.originY.toFixed(2)}, heading ${((frame.yaw * 180) / Math.PI).toFixed(1)}°`)
const nearest = nearestTable(TRACK.points)

mkdirSync('public/assets/circuit/textures', { recursive: true })

for (const id of ids) {
  const zone = ZONES[id]
  const doc = cloneDocument(base)
  const root = doc.getRoot()
  let kept = 0
  for (const { mesh, prim } of primitivesOf(doc)) {
    const pos = prim.getAttribute('POSITION')
    const { count, at } = trianglesOf(prim)
    const keep = []
    const a = [0, 0, 0]
    for (let t = 0; t < count; t += 3) {
      const corners = []
      for (let k = 0; k < 3; k++) {
        pos.getElement(at(t + k), a)
        corners.push(frame.toFrame(a[0], a[1], a[2]))
      }
      let inside
      if (zone.box) inside = corners.some((p) => inBox(p, zone.box))
      else if (corners.some((p) => inBox(p, START_BOX))) inside = false
      else {
        const near = corners.map(([x, , z]) => nearest(x, z)).sort((p, q) => p.distance - q.distance)[0]
        const cx = (corners[0][0] + corners[1][0] + corners[2][0]) / 3
        const cz = (corners[0][2] + corners[1][2] + corners[2][2]) / 3
        const centre = nearest(cx, cz)
        const s = centre.s >= 0 ? centre.s : near.s
        inside = near.distance < REACH && inSpan(s, zone.span)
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
    transformPrimitive(prim, frame.matrix)
    kept += keep.length / 3
  }

  // Optimised like the cars, with smaller textures: scenery is never seen as close. Borders
  // stay where they are, so that neighbouring zones meet without a crack.
  await doc.transform(
    prune(),
    dedup(),
    join({ keepNamed: false }),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.0002, lockBorder: true }),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  )
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  for (const texture of root.listTextures()) {
    const name = texture.getURI().split('/').pop()
    texture.setURI(`textures/${name}`)
  }
  root.listBuffers().forEach((buffer, i) => buffer.setURI(i === 0 ? `${id}.bin` : `${id}-${i}.bin`))

  const out = `public/assets/circuit/${id}.gltf`
  await io.write(out, doc)
  const triangles = root
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
  const bytes = root.listBuffers().reduce((n, b) => n + statSync(`public/assets/circuit/${b.getURI()}`).size, 0)
  console.log(
    `${id}: ${Math.round(kept).toLocaleString('en')} → ${Math.round(triangles).toLocaleString('en')} triangles, ` +
      `${(bytes / 1e6).toFixed(2)} MB of geometry, ${root.listTextures().length} textures`,
  )
}

// Sponsors' marks out of the billboards (the textures are written by the zones above).
await neutralizeTextures('public/assets/circuit/textures')
