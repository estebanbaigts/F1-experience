import { useFrame } from '@react-three/fiber'
import { directorStore } from './director'
import { filmClock, tickFilm } from './film'

/** Runs first in the frame loop: advances the film's clock, then publishes coarse values to the DOM. */
export function DirectorFrame() {
  useFrame((_, dt) => {
    // dt is capped so a long stall (tab in background) does not skip a stretch of race.
    tickFilm(Math.min(dt, 0.1))
    directorStore.set({ local: Math.round(filmClock.local * 100) / 100 })
  }, -1)

  return null
}
