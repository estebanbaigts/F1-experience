import { useGLTF } from '@react-three/drei'
import { getTeam } from '../../data/teams'
import { preloadZones } from '../circuit/zones'
import { RACE_TEAMS } from '../race/draw'
import { CIRCUIT_ZONES } from './config'

/** Starts downloading the circuit and the cars of the grid, so the act is ready when reached. */
export function preloadGrid(): void {
  preloadZones(CIRCUIT_ZONES)
  for (const team of RACE_TEAMS) {
    const url = getTeam(team).model?.url
    if (url) useGLTF.preload(url)
  }
}
