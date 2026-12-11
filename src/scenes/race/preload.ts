import { useGLTF } from '@react-three/drei'
import { getTeam } from '../../data/teams'
import { preloadZones } from '../circuit/zones'
import type { RaceAct } from './raceAct'
import { recordingOf } from './recordings'

/** Starts downloading a race act's circuit zones and cars, and simulates its race ahead of time. */
export function preloadRace(race: RaceAct): void {
  preloadZones(race.zones)
  for (const team of new Set(race.scenario.cars.map((c) => c.team))) {
    const url = getTeam(team).model?.url
    if (url) useGLTF.preload(url)
  }
  recordingOf(race)
}
