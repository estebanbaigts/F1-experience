/**
 * Caps the textures of an optimised car (public/assets/cars/<team-id>.glb) at a given size,
 * geometry untouched. Eight cars of four models are on screen at once: at 2048 and 4096 px their
 * liveries took about 1.2 GB of video memory once decoded, too much for a phone (docs/perf.md).
 *
 *   node scripts/cap-car-textures.mjs <in.glb> <out.glb> [size=1024]
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { textureCompress } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'

const [input, output, size = '1024'] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: node scripts/cap-car-textures.mjs <in.glb> <out.glb> [size]')
  process.exit(1)
}
await MeshoptDecoder.ready
await MeshoptEncoder.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(input)
const max = Number(size)
// Smaller textures keep their size; every texture is re-encoded to WebP.
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [max, max], quality: 90 }))
await io.write(output, doc)
console.log(`${output}: textures capped at ${max} px`)
