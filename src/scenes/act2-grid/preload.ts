import { useGLTF } from '@react-three/drei'
import { getTeam } from '../../data/teams'
import { CIRCUIT_URL, GRID } from './config'

/** Starts downloading the circuit and the cars of the grid, so the act is ready when reached. */
export function preloadGrid(): void {
  useGLTF.preload(CIRCUIT_URL)
  for (const team of new Set(GRID.slots.map((s) => s.team))) {
    const url = getTeam(team).model?.url
    if (url) useGLTF.preload(url)
  }
}
