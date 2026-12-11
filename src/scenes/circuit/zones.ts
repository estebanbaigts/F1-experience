import { useGLTF } from '@react-three/drei'
import { asset } from '../../lib/asset'

/**
 * The circuit model, cut into zones along the lap (`scripts/extract-circuit.mjs`). All zones share
 * one frame (the grid's) and tile the circuit: a scene loads the ones its shots can see.
 */
export const ZONES = ['spa-start', 'la-source', 'raidillon', 'kemmel', 'les-combes', 'rivage', 'pouhon', 'stavelot', 'blanchimont', 'bus-stop'] as const

export type ZoneId = (typeof ZONES)[number]

/**
 * Stretch of the lap each zone covers, metres from the gantry (the cut's centre-line distances;
 * the racing line is within a few metres of them). Scenery up to 170 m from the track is kept
 * with its zone. The start zone is a box around the gantry, on both sides of the line.
 */
export const ZONE_SPANS: Readonly<Record<ZoneId, readonly [number, number]>> = {
  'spa-start': [-300, 130],
  'la-source': [100, 760],
  raidillon: [760, 1500],
  kemmel: [1500, 2150],
  'les-combes': [2150, 2800],
  rivage: [2800, 3500],
  pouhon: [3500, 4450],
  stavelot: [4450, 5700],
  blanchimont: [5700, 6300],
  'bus-stop': [6300, 7000],
}

export const zoneUrl = (id: ZoneId): string => asset(`assets/circuit/${id}.gltf`)

/** Starts downloading zones ahead of the act that shows them. */
export function preloadZones(zones: readonly ZoneId[]): void {
  for (const id of zones) useGLTF.preload(zoneUrl(id))
}

/**
 * Where along the lap the camera is looking (metres from the gantry), set every frame by the
 * scene on stage; NaN shows every zone loaded.
 */
export const zoneView = { u: Number.NaN }

/** How far behind and ahead of the camera's place on the lap the circuit is drawn, metres. */
export const ZONE_REACH = { behind: 500, ahead: 800 } as const

/** Zone `id` is within reach of the place `u` on a lap of `lap` metres. */
export function zoneInView(id: ZoneId, u: number, lap: number): boolean {
  if (Number.isNaN(u)) return true
  const [from, to] = ZONE_SPANS[id]
  // The lap wraps at the line: test the place one lap before and after too.
  return [u - lap, u, u + lap].some((x) => x + ZONE_REACH.ahead >= from && x - ZONE_REACH.behind <= to)
}
