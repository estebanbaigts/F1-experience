import { useFrame } from '@react-three/fiber'
import { useReducedMotion } from '../lib/useMediaQuery'
import { damp, directorFrame, directorStore, locateAct } from './director'

/** Smoothing of the scroll: heavy, like a camera on a dolly. Snappier with reduced motion. */
const LAMBDA = 3.2
const LAMBDA_REDUCED = 9

/** Runs first in the frame loop: eases the progress, then publishes coarse values to the DOM. */
export function DirectorFrame() {
  const reducedMotion = useReducedMotion()

  useFrame((_, dt) => {
    // dt is capped so a long stall (tab in background) does not teleport the camera mid-move.
    directorFrame.progress = damp(directorFrame.progress, directorFrame.target, reducedMotion ? LAMBDA_REDUCED : LAMBDA, Math.min(dt, 0.1))
    const { act } = locateAct(directorFrame.progress)
    directorStore.set({ act, progress: Math.round(directorFrame.progress * 100) / 100 })
  }, -1)

  return null
}
