import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Matrix4, PerspectiveCamera, Vector2 } from 'three'
import { uiStore } from '../../app/ui-store'
import { debugCamera } from '../../cameras/debugCamera'
import { fitFov } from '../../cameras/lens'
import { captionAt, directorStore } from '../../director/director'
import { filmClock, filmStore, nextAct, slideHandler } from '../../director/film'
import { Circuit } from '../circuit/Circuit'
import { ChequeredFlag } from './ChequeredFlag'
import { localAtTime, raceTimeAt } from './playhead'
import type { RaceAct } from './raceAct'
import { frameShot, newCameraFrame, shotAt } from './raceCamera'
import { raceCars } from './carParts'
import { rigOf, rollWheels, setRearLights } from '../../cars/carRig'
import { RaceCars } from './RaceCars'
import { raceFrame, raceStore, sizeRaceFrame } from './raceState'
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

/** Seconds on the act's last image before the next act cuts in. */
const HOLD = 1.6
const shot = newCameraFrame()
const pose = newPose()
const SPARKS = 1200
const sparkPool = createSparkPool(SPARKS)
const sparkMesh = createSparkMesh(SPARKS)
/** Race time of the last frame, for the sparks' step; NaN until the first frame of an act. */
const sparkClock = { time: Number.NaN }
const carMatrix = new Matrix4()
const buffer = new Vector2()

/** One of Acts III to VII: a stretch of race, played in real time. */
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
    return () => {
      slideHandler.current = null
      if (camera instanceof PerspectiveCamera) {
        camera.near = previous.near
        camera.far = previous.far
        camera.updateProjectionMatrix()
      }
      camera.up.set(0, 1, 0)
      raceStore.set({ live: false, finished: false, overtake: false })
    }
  }, [get, race])

  useFrame(({ camera, gl }) => {
    // The film has already moved on; this act only waits to be taken down.
    if (filmStore.get().act !== race.act) return
    sizeRaceFrame(race.scenario.cars.length)
    // Real time: the act's clock is the race's, held on the last image before the next act.
    const duration = race.scenario.duration
    const t = Math.min(Math.max(filmClock.time, 0), duration)
    raceFrame.time = t
    filmClock.local = Math.min(filmClock.time / (duration + HOLD), 1)
    if (filmClock.time >= duration + HOLD) nextAct()
    // Race time since the last frame: nothing moves while the race is paused or played back.
    const step = Number.isNaN(sparkClock.time) ? 0 : Math.min(Math.max(t - sparkClock.time, 0), 0.05)
    sparkClock.time = t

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
      if (i === race.hero) raceFrame.hero.set(pose.x, pose.y, pose.z)
    })

    stepSparks(sparkPool, step)
    gl.getDrawingBufferSize(buffer)
    drawSparks(sparkMesh, sparkPool, buffer.x, buffer.y, gl.getPixelRatio())

    // Camera.
    const { index, local } = shotAt(race.shots, t, race.scenario.duration)
    frameShot(race.shots[index]!, local, t, raceFrame.cars, shot)
    if (debugCamera) {
      shot.position.set(...debugCamera.position)
      shot.target.set(...debugCamera.target)
      shot.fov = debugCamera.fov
      shot.roll = 0
    }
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
    const hero = raceFrame.cars[race.hero]!
    directorStore.set({ caption: captionAt(race.captions, localAtTime(race.timeline, t)) })
    raceStore.set({
      live: true,
      lap: race.lap,
      speed: Math.round(hero.v * 3.6),
      team: race.scenario.cars[race.hero]!.team,
      leader: race.scenario.cars[leader]!.team,
      // Before the start, a time gap means nothing.
      gap: second < 0 || hero.v < 1 ? -1 : Math.round(Math.abs(timeGap(rec, leader, second, t)) * 100) / 100,
      overtake: hero.overtake > 0.5,
      finished: raceFrame.pastLine !== null && raceFrame.pastLine >= 0,
    })
  })

  return (
    <>
      <RaceSky dusk={race.dusk} />
      <Circuit zones={race.zones} />
      <RaceCars teams={teams} />
      <primitive object={sparkMesh.mesh} />
      {race.finish !== undefined && <ChequeredFlag line={race.finish} />}
    </>
  )
}
