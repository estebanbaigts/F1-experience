import { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useDeferredValue, useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry } from 'three'
import { uiStore } from '../../app/ui-store'
import { fitFov } from '../../cameras/lens'
import { TeamCar } from '../../cars/TeamCar'
import { getTeam } from '../../data/teams'
import { damp, directorStore } from '../../director/director'
import { filmClock, filmStore, nextAct, slideHandler } from '../../director/film'
import { useStore } from '../../lib/store'
import { useReducedMotion } from '../../lib/useMediaQuery'
import { raceDrawStore } from '../race/draw'
import { OptionalPart } from '../../ui/OptionalPart'
import { Ambience } from './box/Ambience'
import { BOX, CABINET_SIZE, CABINETS } from './box/layout'
import { PitBox } from './box/PitBox'
import { WheelStacks } from './box/WheelStacks'
import { GARAGE } from './config'
import { Crew } from './crew/Crew'
import { GarageSet } from './GarageSet'
import { Hotspots } from './Hotspots'
import { createLightRig, playIntro } from './intro'
import { ACT1_CAPTIONS, ACT1_SHOTS } from './shots'
import { GARAGE_EXIT, garageView, leaveGarage } from './view'

/** Index of this act in the film (ACTS). */
const ACT = 0
/** Light levels, mutated every frame by GSAP and the exit (outside React, like the director). */
const rig = createLightRig(GARAGE.strips.length)
/** The last shot: the wide view the camera pulls back to as the lights go out. */
const EXIT_SHOT = ACT1_SHOTS[ACT1_SHOTS.length - 1]!
/** The caption that goes with leaving: the garage goes dark. */
const EXIT_CAPTION = ACT1_CAPTIONS.length - 1
/** Slow turntable before the visitor first touches the view, rad/s. */
const DRIFT = 0.035
/** What the camera turns around while the visitor looks around: the middle of the car. */
const PIVOT = [0, 0.45, 0.1] as const
/**
 * Closest the camera comes to the pivot while looking around: the nose and the wings are about
 * 2.9 m from it, so no turn goes through the car. A part's shot comes closer (SHOT_MIN).
 */
const LOOK_AROUND_MIN = 3.1
const SHOT_MIN = 1.4
/** Turning again after a part's shot: the camera steps back to see the whole car through the long lens. */
const LOOK_AROUND_BACK = 6.5

/**
 * The walls and ceiling of the box, and the cabinets standing out of the side walls, invisible:
 * the orbiting camera stops against them instead of passing through. The front stays open onto
 * the pit lane.
 */
function walls(): Mesh[] {
  const material = new MeshBasicMaterial({ side: DoubleSide })
  const inset = 0.35
  const depth = BOX.front - BOX.back
  const make = (width: number, height: number, place: (m: Mesh) => void) => {
    const mesh = new Mesh(new PlaneGeometry(width, height), material)
    place(mesh)
    mesh.updateMatrixWorld(true)
    return mesh
  }
  return [
    make(BOX.halfWidth * 2, BOX.height, (m) => m.position.set(0, BOX.height / 2, BOX.back + inset)),
    make(depth, BOX.height, (m) => {
      m.position.set(-BOX.halfWidth + inset, BOX.height / 2, (BOX.front + BOX.back) / 2)
      m.rotation.y = Math.PI / 2
    }),
    make(depth, BOX.height, (m) => {
      m.position.set(BOX.halfWidth - inset, BOX.height / 2, (BOX.front + BOX.back) / 2)
      m.rotation.y = Math.PI / 2
    }),
    make(BOX.halfWidth * 2, depth, (m) => {
      m.position.set(0, BOX.height - inset, (BOX.front + BOX.back) / 2)
      m.rotation.x = Math.PI / 2
    }),
    ...CABINETS.map((cab) => {
      // From the wall to the cabinet's front, a little higher and longer: the lens never grazes it.
      const reach = CABINET_SIZE.offset + CABINET_SIZE.depth / 2 + inset
      const height = CABINET_SIZE.height + inset
      const mesh = new Mesh(new BoxGeometry(reach, height, cab.to - cab.from + 2 * inset), material)
      mesh.position.set(cab.side * (BOX.halfWidth - reach / 2), height / 2, (cab.from + cab.to) / 2)
      mesh.updateMatrixWorld(true)
      return mesh
    }),
  ]
}

export function Act1Garage() {
  const reducedMotion = useReducedMotion()
  const get = useThree((s) => s.get)
  const controls = useRef<CameraControls>(null)
  const colliders = useMemo(() => walls(), [])
  const touched = useRef(false)
  // The visitor's car. While another one downloads, the garage keeps showing the last (deferred).
  const team = useDeferredValue(useStore(raceDrawStore, (s) => s.team))
  const hero = getTeam(team)

  useEffect(() => {
    const tl = playIntro(rig, reducedMotion, () => uiStore.set({ revealed: true }))
    return () => {
      tl.kill()
    }
  }, [reducedMotion])

  useEffect(() => {
    const c = controls.current
    garageView.focus = -1
    garageView.leftAt = -1
    if (!c) return
    c.colliderMeshes = colliders
    c.setLookAt(...GARAGE.camera.position, ...GARAGE.camera.target, false)
    const onStart = () => {
      const fromPart = garageView.focus >= 0
      touched.current = true
      garageView.focus = -1
      uiStore.set({ explored: true })
      // Back to turning around the whole car, from far enough to stay out of it.
      c.minDistance = LOOK_AROUND_MIN
      void c.setTarget(...PIVOT, !reducedMotion)
      const back = fromPart ? LOOK_AROUND_BACK : LOOK_AROUND_MIN
      if (c.distance < back) void c.dollyTo(back, !reducedMotion)
    }
    c.addEventListener('controlstart', onStart)
    // A caption's slide flies the camera to its part of the car; the last one leaves the garage.
    slideHandler.current = (index) => {
      if (index === EXIT_CAPTION) {
        leaveGarage()
        return
      }
      const shot = ACT1_SHOTS[index + 1]
      if (!shot || garageView.leftAt >= 0) return
      touched.current = true
      garageView.focus = index
      uiStore.set({ explored: true })
      c.minDistance = SHOT_MIN
      void c.setLookAt(...shot.position, ...shot.target, !reducedMotion)
    }
    return () => {
      c.removeEventListener('controlstart', onStart)
      slideHandler.current = null
      // Leaving the act: the next scene owns the camera lens.
      const { camera } = get()
      if (camera instanceof PerspectiveCamera) camera.fov = GARAGE.camera.fov
    }
  }, [colliders, get, reducedMotion])

  useFrame(({ camera }, delta) => {
    if (filmStore.get().act !== ACT) return
    const c = controls.current
    const dt = Math.min(delta, 0.1)

    // Leaving: the camera pulls back to the wide shot while the lights go out, then the grid.
    let exit = 0
    if (garageView.leftAt >= 0) {
      exit = Math.min((filmClock.time - garageView.leftAt) / GARAGE_EXIT, 1)
      if (c && c.enabled) {
        c.enabled = false
        void c.setLookAt(...EXIT_SHOT.position, ...EXIT_SHOT.target, !reducedMotion)
      }
      if (exit >= 1) nextAct()
    } else if (c && !touched.current && !reducedMotion && uiStore.get().revealed) {
      void c.rotate(DRIFT * dt, 0, false)
    }
    filmClock.exit = MathUtils.smoothstep(exit, 0, 0.85)
    rig.master = 1 - filmClock.exit

    // The lens of the shot in view: the default long lens while looking around.
    const shot = garageView.leftAt >= 0 ? EXIT_SHOT : garageView.focus >= 0 ? ACT1_SHOTS[garageView.focus + 1] : undefined
    if (camera instanceof PerspectiveCamera) {
      const fov = fitFov(shot?.fov ?? GARAGE.camera.fov, camera.aspect)
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = damp(camera.fov, fov, 3, dt)
        camera.updateProjectionMatrix()
      }
    }

    const caption = garageView.leftAt >= 0 ? EXIT_CAPTION : garageView.focus
    const at = ACT1_CAPTIONS[caption]
    filmClock.local = garageView.leftAt >= 0 ? 0.9 + 0.1 * exit : at ? (at.from + at.to) / 2 : 0
    directorStore.set({ caption })
  })

  return (
    <>
      <CameraControls
        ref={controls}
        makeDefault
        minDistance={LOOK_AROUND_MIN}
        maxDistance={11.5}
        minPolarAngle={0.18}
        maxPolarAngle={1.5}
        smoothTime={0.55}
        draggingSmoothTime={0.12}
        dollySpeed={0.6}
      />
      <GarageSet rig={rig} />
      <PitBox accent={hero.livery.accent} rig={rig} />
      <Ambience accent={hero.livery.accent} rig={rig} />
      {/* Scenery: the garage still opens if one of these models fails to load. */}
      <OptionalPart name="Wheel stacks">
        <WheelStacks />
      </OptionalPart>
      <OptionalPart name="Garage crew">
        <Crew />
      </OptionalPart>
      <TeamCar teamId={team} />
      <Hotspots />
    </>
  )
}
