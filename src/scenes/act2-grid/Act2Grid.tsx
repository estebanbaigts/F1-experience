import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { uiStore } from '../../app/ui-store'
import { CameraPath } from '../../cameras/shots'
import { useCameraPath } from '../../cameras/useCameraPath'
import { captionAt, damp, directorStore } from '../../director/director'
import { filmClock, filmStore, nextAct, slideHandler } from '../../director/film'
import { callLightsOut, LIGHT_COUNT, procedure, resetStart, START, startState, startStore } from '../../director/startSequence'
import { Circuit } from '../circuit/Circuit'
import { CIRCUIT_ZONES } from './config'
import { DuskSky } from './DuskSky'
import { GridCars } from './GridCars'
import { askForLights, GRID_VIEW, gridView } from './procedure'
import { ACT2_CAPTIONS, ACT2_SHOTS } from './shots'
import { stage } from './stage'
import { StartLights } from './StartLights'

/** Index of this act in the film (ACTS). */
const ACT = 1
const path = new CameraPath(ACT2_SHOTS)
/** A whole circuit in view: the lens reaches much further than in the garage. */
const CLIP = { near: 0.2, far: 1600 }
/** Captions shown while the lights come on, and once they are all on. */
const LIGHTS_CAPTION = 4
const ARMED_CAPTION = 5
/** Seconds from the first light to the moment lights out may be called. */
const TO_ARMED = (LIGHT_COUNT - 1) * START.gap + START.hold

/** Act II — the starting grid at Spa, at dusk, up to the moment the visitor calls lights out. */
export function Act2Grid() {
  const get = useThree((s) => s.get)

  useEffect(() => {
    const { camera } = get()
    const previous = { near: camera.near, far: camera.far }
    if (camera instanceof PerspectiveCamera) {
      camera.near = CLIP.near
      camera.far = CLIP.far
      camera.updateProjectionMatrix()
    }
    // Entered directly (from the chapter strip): the interface must show without Act I's intro.
    uiStore.set({ revealed: true })
    resetStart()
    gridView.started = false
    // The flyover captions move the camera there; the last two run the start.
    slideHandler.current = (index) => {
      if (index === LIGHTS_CAPTION) askForLights()
      else if (index === ARMED_CAPTION) callLightsOut()
      else if (procedure.firstLight === null) {
        const caption = ACT2_CAPTIONS[index]
        if (caption) filmClock.time = (((caption.from + caption.to) / 2) * GRID_VIEW.flyover) / GRID_VIEW.lights
      }
    }
    return () => {
      if (camera instanceof PerspectiveCamera) {
        camera.near = previous.near
        camera.far = previous.far
        camera.updateProjectionMatrix()
      }
      stage.fade = 0
      stage.launch = -1
      slideHandler.current = null
    }
  }, [get])

  useCameraPath(path, () => gridView.local, 0.5)

  useFrame((_, delta) => {
    // The film has already moved on (the race cuts in); this act only waits to be taken down.
    if (filmStore.get().act !== ACT) return
    const time = filmClock.time
    const start = startState(procedure, time)
    startStore.set(start)

    // The camera: the flyover on its own clock, then the gantry, eased so that a request for the
    // lights mid-flyover sends it gliding along its path instead of cutting.
    let target: number = GRID_VIEW.armed
    if (start.phase === 'waiting') target = Math.min(time / GRID_VIEW.flyover, 1) * GRID_VIEW.lights
    else if (start.phase === 'lighting') {
      const since = Math.max(time - procedure.firstLight!, 0)
      target = GRID_VIEW.lights + (GRID_VIEW.armed - GRID_VIEW.lights) * Math.min(since / TO_ARMED, 1)
    }
    gridView.local = gridView.started ? damp(gridView.local, target, 1.4, Math.min(delta, 0.1)) : target
    gridView.started = true

    stage.fade = MathUtils.smoothstep(time, 0, GRID_VIEW.fadeIn)
    // Lights out: the cars launch in real time, then the race takes over at the same moment.
    const launch = start.out ? time - procedure.out! : -1
    stage.launch = launch
    filmClock.local = start.out ? GRID_VIEW.armed + (1 - GRID_VIEW.armed) * Math.min(launch / GRID_VIEW.hold, 1) : gridView.local

    const caption =
      start.phase === 'waiting' ? captionAt(ACT2_CAPTIONS, gridView.local) : start.phase === 'lighting' ? LIGHTS_CAPTION : ARMED_CAPTION
    directorStore.set({ caption })

    if (start.out && launch >= GRID_VIEW.hold) nextAct(GRID_VIEW.hold)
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
