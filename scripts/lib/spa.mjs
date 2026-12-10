/**
 * Shared helpers for the Spa-Francorchamps source model (CC-BY 4.0, Dave Love; see CREDITS.md).
 *
 * Every extracted asset uses one frame, the one of the starting grid: origin on the asphalt
 * under the start light panel, metres, Y up, +Z in the direction of the race at the grid.
 * Zones and track data can then be combined in a scene without any further transform.
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { clearNodeTransform, flatten } from '@gltf-transform/functions'

/** A point above the track: the start light panel, in the source model's world space. */
export const FRAME_ANCHOR = [-322.1, 26.5, -746.5]

/**
 * Materials of the asphalt, decals excluded (the pit lanes are asphalt too: the white lines tell
 * them apart). The asphalt also runs under the gravel traps, hence COVER.
 */
export const ASPHALT = /^asph(?!_patch)/
/**
 * Ground that is not track when it lies on the asphalt: gravel, grass, kerbs, run-off grids,
 * barriers. A cell is track only where the asphalt is the top surface.
 */
export const COVER = /^(sand|GRASS|grass|carpet|grilles|kerb|CURB|construction_dirt|water|Parking|road-ext|concrete-barrie|walls|barriers|jersey|grails)/
/** White lines painted along the edges of the track (and elsewhere). */
export const LINES = /^line\./
/**
 * Rubber laid down on the asphalt (decals): the lines the cars take. groove1 and groove2 are
 * the racing line, groove_custom the wide band of the start straight, groove3 the braking marks.
 */
export const GROOVES = [/^groove1\./, /^groove2\./, /^groove3\./, /^groove_custom/]

export const materialName = (prim) => prim.getMaterial()?.getName() ?? ''

export function primitivesOf(doc) {
  return doc
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives().map((prim) => ({ mesh, prim })))
}

export function trianglesOf(prim) {
  const indices = prim.getIndices()
  const count = indices ? indices.getCount() : prim.getAttribute('POSITION').getCount()
  return { count, at: (i) => (indices ? indices.getScalar(i) : i) }
}

/** Reads the source and bakes every node transform: positions become world positions. */
export async function readFlattened(source, io = new NodeIO().registerExtensions(ALL_EXTENSIONS)) {
  const doc = await io.read(source)
  await doc.transform(flatten())
  for (const node of doc.getRoot().listNodes()) clearNodeTransform(node)
  return doc
}

/**
 * The grid's frame. The direction of travel is the main axis of the asphalt around the anchor
 * (2D principal component), oriented from the Bus Stop towards La Source.
 */
export function computeFrame(doc) {
  const [ax, , az] = FRAME_ANCHOR
  const near = []
  for (const { prim } of primitivesOf(doc)) {
    if (!/^asph(\.|_new)/.test(materialName(prim))) continue
    const pos = prim.getAttribute('POSITION')
    const { count, at } = trianglesOf(prim)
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
  if (dir[1] > 0) dir = [-dir[0], -dir[1]]
  const ground = near.filter((p) => Math.hypot(p[0] - ax, p[2] - az) < 12).sort((p, q) => p[1] - q[1])
  const originY = ground.length ? ground[Math.floor(ground.length / 2)][1] : FRAME_ANCHOR[1] - 6.5
  const yaw = Math.atan2(dir[0], dir[1])
  const c = Math.cos(-yaw)
  const s = Math.sin(-yaw)
  return {
    yaw,
    originY,
    /** Source world position → grid frame. */
    toFrame: (x, y, z) => {
      const dx = x - ax
      const dz = z - az
      return [c * dx + s * dz, y - originY, -s * dx + c * dz]
    },
    /** The same transform as a column-major 4×4 matrix (glTF convention). */
    matrix: [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -(c * ax + s * az), -originY, -(-s * ax + c * az), 1],
  }
}
