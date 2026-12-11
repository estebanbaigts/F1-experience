import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { uiStore } from '../../app/ui-store'
import { CameraPath } from '../../cameras/shots'
import { useCameraPath } from '../../cameras/useCameraPath'
import { actLocal, captionAt, directorFrame, directorStore } from '../../director/director'
import { startState, startStore } from '../../director/startSequence'
import { useReducedMotion } from '../../lib/useMediaQuery'
import { Circuit } from '../circuit/Circuit'
import { CIRCUIT_ZONES, GRID } from './config'
import { DuskSky } from './DuskSky'
import { GridCars } from './GridCars'
import { ACT2_CAPTIONS, ACT2_SHOTS } from './shots'
import { stage } from './stage'
import { StartLights } from './StartLights'

/** Index of this act in the film (ACTS). */
const ACT = 1
const path = new CameraPath(ACT2_SHOTS)
/** Clock time at which the lights went out, or −1. */
const lightsOutAt = { time: -1 }
/** A whole circuit in view: the lens reaches much further than in the garage. */
const CLIP = { near: 0.2, far: 1600 }

/** Act II — the starting grid at Spa, at dusk, up to the moment the lights go out. */
export function Act2Grid() {
  const reducedMotion = useReducedMotion()
  const get = useThree((s) => s.get)

  useEffect(() => {
    const { camera } = get()
    const previous = { near: camera.near, far: camera.far }
    if (camera instanceof PerspectiveCamera) {
      camera.near = CLIP.near
      camera.far = CLIP.far
      camera.updateProjectionMatrix()
    }
    // Entered directly (page reloaded mid-film): the interface must show without Act I's intro.
    uiStore.set({ revealed: true })
    return () => {
      if (camera instanceof PerspectiveCamera) {
        camera.near = previous.near
        camera.far = previous.far
        camera.updateProjectionMatrix()
      }
      stage.fade = 0
      stage.launch = -1
    }
  }, [get])

  useCameraPath(path, ACT, 0.5)

  useFrame(({ clock }) => {
    const local = actLocal(ACT, directorFrame.progress)
    stage.fade = MathUtils.smoothstep(local, 0, GRID.fadeIn)
    directorStore.set({ caption: captionAt(ACT2_CAPTIONS, local) })

    const start = startState(local)
    startStore.set(start)
    // Lights out: the cars launch in real time, whatever the scroll does next.
    // Scrolling back above the start parks them again. Reduced motion keeps them parked.
    if (!start.out || reducedMotion) {
      stage.launch = -1
      lightsOutAt.time = -1
    } else {
      if (lightsOutAt.time < 0) lightsOutAt.time = clock.elapsedTime
      stage.launch = Math.min(clock.elapsedTime - lightsOutAt.time, GRID.launch.duration)
    }
  })

  return (
    <>
      <DuskSky />
      <Circuit zones={CIRCUIT_ZONES} />
      <GridCars />
      <StartLights />
    </>
  )
}
