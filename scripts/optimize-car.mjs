/**
 * Optimises a downloaded car model (glTF) for the web.
 *
 *   node scripts/optimize-car.mjs <source/scene.gltf> <team-id> [--hero]
 *
 * `--hero` keeps 4K textures and finer geometry, for the car filmed in close-up (act I).
 *
 * Output: public/assets/cars/<team-id>.glb — welded, simplified, meshopt-compressed,
 * with textures resized and re-encoded as WebP. Source models are not committed:
 * see CREDITS.md for their origin and licence.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, flatten, join, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const args = process.argv.slice(2)
const hero = args.includes('--hero')
const [source, teamId] = args.filter((a) => !a.startsWith('--'))
if (!source || !teamId || !/^[a-z0-9-]+$/.test(teamId)) {
  console.error('Usage: node scripts/optimize-car.mjs <scene.gltf> <team-id> [--hero]')
  process.exit(1)
}
const maxTexture = hero ? 4096 : 2048

await MeshoptEncoder.ready
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(source)

await doc.transform(
  dedup(),
  flatten(),
  join({ keepNamed: false }),
  weld(),
  // Keep silhouettes intact for close-ups: stop as soon as the error becomes visible.
  simplify({ simplifier: MeshoptSimplifier, ratio: hero ? 0.75 : 0.5, error: hero ? 0.0002 : 0.0004 }),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [maxTexture, maxTexture], quality: hero ? 90 : 88 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
doc.createExtension(EXTMeshoptCompression).setRequired(true)

const out = `public/assets/cars/${teamId}.glb`
await io.write(out, doc)
const tris = doc
  .getRoot()
  .listMeshes()
  .flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
console.log(`${out}: ${Math.round(tris).toLocaleString('en')} triangles`)
