import { useGLTF } from '@react-three/drei'

/**
 * The circuit model, cut into zones along the lap (`scripts/extract-circuit.mjs`). All zones share
 * one frame (the grid's) and tile the circuit: a scene loads the ones its shots can see.
 */
export const ZONES = ['spa-start', 'la-source', 'raidillon', 'kemmel', 'les-combes', 'blanchimont', 'bus-stop'] as const

export type ZoneId = (typeof ZONES)[number]

export const zoneUrl = (id: ZoneId): string => `/assets/circuit/${id}.gltf`

/** Starts downloading zones ahead of the act that shows them. */
export function preloadZones(zones: readonly ZoneId[]): void {
  for (const id of zones) useGLTF.preload(zoneUrl(id))
}
