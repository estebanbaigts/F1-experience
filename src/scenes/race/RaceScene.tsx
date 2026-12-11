import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Matrix4, PerspectiveCamera, Vector2 } from 'three'
import { uiStore } from '../../app/ui-store'
import { debugCamera } from '../../cameras/debugCamera'
import { fitFov } from '../../cameras/lens'
import { captionAt, directorStore } from '../../director/director'
import { filmClock, filmStore, nextAct, slideHandler } from '../../director/film'
import { Circuit } from '../circuit/Circuit'
import { zoneView, type ZoneId } from '../circuit/zones'
import { HOLD } from './lap'
import { ChequeredFlag } from './ChequeredFlag'
import { localAtTime, raceTimeAt } from './playhead'
import type { RaceAct } from './raceAct'
import { chaseShot, frameOrbit, frameShot, newCameraFrame, onboardShot, shotAt, tvFov, tvShot } from './raceCamera'
import { raceCars } from './carParts'
import { rigOf, rollWheels, setRearLights } from '../../cars/carRig'
import { RaceCars } from './RaceCars'
import { raceFrame, raceStore, sizeRaceFrame, type TowerRow } from './raceState'
import { followedCar, orbit, ORBIT_LIMITS, raceView } from './raceView'
import { RaceSky } from './RaceSky'
import { createSparkMesh, drawSparks } from './sparkMesh'
import { createSparkPool, emitSparks, stepSparks } from './sparks'
import { recordingOf } from './recordings'
import { sampleCar, timeGap } from './sim'
import { newPose, poseAt } from './track'

/** A whole circuit in view: the lens reaches much further than in the garage. */
const CLIP = { near: 0.2, far: 1600 }
/** Rear lights flash at about 4 Hz while the battery recharges. */
const FLASH_HZ = 4

/** The zones the race opens on: the scene waits for them; the rest of the lap loads behind. */
const OPENING: readonly ZoneId[] = ['spa-start', 'la-source', 'raidillon']
const shot = newCameraFrame()
const pose = newPose()
const SPARKS = 1200
const sparkPool = createSparkPool(SPARKS)
const sparkMesh = createSparkMesh(SPARKS)
/** Race time of the last frame, for the sparks' step; NaN until the first frame of an act. */
const sparkClock = { time: Number.NaN }
const carMatrix = new Matrix4()
const buffer = new Vector2()
/** The timing tower is refreshed this often, seconds of race. */
const TOWER_EVERY = 0.25
const tower = { at: Number.NEGATIVE_INFINITY }
const clamp = (x: number, [min, max]: readonly [number, number]) => Math.min(Math.max(x, min), max)

/** Act III: the race, a whole lap played in real time. */
export function RaceScene({ race }: { race: RaceAct }) {
  const get = useThree((s) => s.get)
  const rec = useMemo(() => recordingOf(race), [race])
  const teams = useMemo(() => race.scenario.cars.map((c) => c.team), [race])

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
    sparkPool.count = 0
    sparkClock.time = Number.NaN
    // A caption's slide jumps to its moment of the race.
    slideHandler.current = (index) => {
      const caption = race.captions[index]
      if (caption) filmClock.time = raceTimeAt(race.timeline, caption.from)
    }
    tower.at = Number.NEGATIVE_INFINITY
    // The free camera: drag to turn around the followed car, wheel to come closer.
    const canvas = get().gl.domElement
    let drag: { x: number; y: number } | null = null
    const free = () => raceView.get().view === 'free'
    const onDown = (e: PointerEvent) => {
      if (!free()) return
      drag = { x: e.clientX, y: e.clientY }
      canvas.setPointerCapture(e.pointerId)
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      orbit.yaw -= (e.clientX - drag.x) * 0.006
      orbit.pitch = clamp(orbit.pitch + (e.clientY - drag.y) * 0.004, ORBIT_LIMITS.pitch)
      drag = { x: e.clientX, y: e.clientY }
    }
    const onUp = () => {
      drag = null
    }
    const onWheel = (e: WheelEvent) => {
      if (!free()) return
      e.preventDefault()
      orbit.distance = clamp(orbit.distance * Math.exp(e.deltaY * 0.0012), ORBIT_LIMITS.distance)
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
      slideHandler.current = null
      if (camera instanceof PerspectiveCamera) {
        camera.near = previous.near
        camera.far = previous.far
        camera.updateProjectionMatrix()
      }
      camera.up.set(0, 1, 0)
      zoneView.u = Number.NaN
      raceStore.set({ live: false, finished: false, overtake: false, tower: [] })
    }
  }, [get, race])

  useFrame(({ camera, gl }) => {
    // The film has already moved on; this act only waits to be taken down.
    if (filmStore.get().act !== race.act) return
    sizeRaceFrame(race.scenario.cars.length)
    // Real time: the act's clock is the race's, held on the last image before the end.
    const duration = race.scenario.duration
    const t = Math.min(Math.max(filmClock.time, 0), duration)
    raceFrame.time = t
    filmClock.local = Math.min(filmClock.time / (duration + HOLD), 1)
    if (filmClock.time >= duration + HOLD) nextAct()
    // Race time since the last frame: nothing moves while the race is paused or played back.
    const step = Number.isNaN(sparkClock.time) ? 0 : Math.min(Math.max(t - sparkClock.time, 0), 0.05)
    sparkClock.time = t

    // The car the visitor follows: the HUD reads it, the sun's shadows and the cameras follow it.
    const { view } = raceView.get()
    const focus = followedCar(teams, race.hero)

    // Cars.
    race.scenario.cars.forEach((_, i) => {
      const sample = sampleCar(rec, i, t, raceFrame.cars[i]!)
      poseAt(sample.u, sample.d, pose)
      const group = raceCars.groups[i]
      if (group) {
        group.position.set(pose.x, pose.y, pose.z)
        group.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')
        const rig = rigOf(group)
        if (rig) {
          rollWheels(rig, sample.u)
          setRearLights(rig, sample.recharging && Math.floor(t * FLASH_HZ * 2) % 2 === 0)
        }
        group.updateMatrix()
        if (group.parent) carMatrix.multiplyMatrices(group.parent.matrixWorld, group.matrix)
        else carMatrix.copy(group.matrix)
        emitSparks(sparkPool, i, carMatrix, sample.u, sample.v, step)
      }
      if (i === focus) raceFrame.hero.set(pose.x, pose.y, pose.z)
    })

    stepSparks(sparkPool, step)
    gl.getDrawingBufferSize(buffer)
    drawSparks(sparkMesh, sparkPool, buffer.x, buffer.y, gl.getPixelRatio())

    // Camera: the director's shots, or the visitor's camera on the car they follow.
    let shown = focus
    if (view === 'director') {
      const { index, local } = shotAt(race.shots, t, race.scenario.duration)
      frameShot(race.shots[index]!, local, t, raceFrame.cars, shot)
      shown = race.shots[index]!.car
    } else if (view === 'chase') frameShot(chaseShot(focus), 0, t, raceFrame.cars, shot)
    else if (view === 'onboard') frameShot(onboardShot(focus), 0, t, raceFrame.cars, shot)
    else if (view === 'tv') {
      frameShot(tvShot(raceFrame.cars[focus]!.u, focus), 0, t, raceFrame.cars, shot)
      shot.fov = tvFov(shot)
    } else frameOrbit(raceFrame.cars[focus]!, orbit, shot)
    if (debugCamera) {
      shot.position.set(...debugCamera.position)
      shot.target.set(...debugCamera.target)
      shot.fov = debugCamera.fov
      shot.roll = 0
    }
    // The circuit is drawn around the car in the shot.
    zoneView.u = raceFrame.cars[shown]!.u
    camera.position.copy(shot.position)
    camera.up.set(0, 1, 0)
    camera.lookAt(shot.target)
    if (shot.roll !== 0) camera.rotateZ(-shot.roll)
    if (camera instanceof PerspectiveCamera) {
      const fov = fitFov(shot.fov, camera.aspect)
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }

    // Leader, gap, line.
    let leader = 0
    let second = -1
    raceFrame.cars.forEach((c, i) => {
      if (c.u > raceFrame.cars[leader]!.u) leader = i
    })
    raceFrame.cars.forEach((c, i) => {
      if (i !== leader && (second < 0 || c.u > raceFrame.cars[second]!.u)) second = i
    })
    raceFrame.leader = leader
    raceFrame.pastLine = race.finish === undefined ? null : raceFrame.cars[leader]!.u - race.finish
    const followed = raceFrame.cars[focus]!
    const moving = followed.v >= 1
    directorStore.set({ caption: captionAt(race.captions, localAtTime(race.timeline, t)) })
    // The timing tower, a few times a second (or at once on a jump in time).
    if (Math.abs(t - tower.at) >= TOWER_EVERY) {
      tower.at = t
      const order = raceFrame.cars.map((c, i) => ({ i, u: c.u })).sort((a, b) => b.u - a.u)
      const rows: TowerRow[] = order.map(({ i }) => ({
        car: i,
        team: teams[i]!,
        // Before the start, a time gap means nothing.
        gap: i === leader || !moving ? 0 : Math.round(Math.abs(timeGap(rec, leader, i, t)) * 10) / 10,
      }))
      raceStore.set({ tower: rows })
    }
    raceStore.set({
      live: true,
      lap: race.lap,
      focus,
      speed: Math.round(followed.v * 3.6),
      team: teams[focus]!,
      leader: teams[leader]!,
      gap: second < 0 || !moving ? -1 : Math.round(Math.abs(timeGap(rec, leader, second, t)) * 100) / 100,
      overtake: followed.overtake > 0.5,
      finished: raceFrame.pastLine !== null && raceFrame.pastLine >= 0,
    })
  })

  return (
    <>
      <RaceSky dusk={race.dusk} />
      <Circuit zones={OPENING} later={race.zones.filter((z) => !OPENING.includes(z))} />
      <RaceCars teams={teams} />
      <primitive object={sparkMesh.mesh} />
      {race.finish !== undefined && <ChequeredFlag line={race.finish} />}
    </>
  )
}
