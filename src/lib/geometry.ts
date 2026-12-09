import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Merges parts that share one material into a single geometry (one draw call).
 * Extrusions are non-indexed while primitives are indexed: everything is flattened first.
 * The input geometries are disposed.
 */
export function mergeAll(parts: BufferGeometry[]): BufferGeometry {
  const prepared = parts.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g
    if (flat !== g) g.dispose()
    return flat
  })
  const merged = mergeGeometries(prepared, false)
  prepared.forEach((g) => g.dispose())
  if (!merged) throw new Error('Unable to merge geometry: attribute mismatch')
  return merged
}
