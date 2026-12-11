import type { Camera } from 'three'
import { filmClock, filmStore } from '../director/film'
import { startStore } from '../director/startSequence'
import { GRID } from '../scenes/act2-grid/config'
import { forward, launchDistance, placeCar } from '../scenes/act2-grid/grid'
import { stage } from '../scenes/act2-grid/stage'
import { raceDrawStore } from '../scenes/race/draw'
import { currentLap, RACE_ACT } from '../scenes/race/lap'
import { raceFrame, raceStore } from '../scenes/race/raceState'
import { curvatureAt, LAP, newPose, poseAt, roomAt } from '../scenes/race/track'
import { gridRevs, launchRevs } from './engineModel'
import type { SoundCar, SoundFrame } from './soundscape'

const GARAGE_ACT = 0
const GRID_ACT = 1
/**
 * People within earshot along the lap: the big grandstands of the start and finish, fewer in
 * the forest (by distance from the gantry, metres).
 */
function crowdAt(u: number): number {
  const fromLine = Math.min(Math.abs(u), Math.abs(u - LAP))
  return 0.2 + 0.7 * Math.max(0, 1 - fromLine / 600)
}
/** Grip at which the tyres start to be heard, and the span to a full squeal (g). */
const SQUEAL = { from: 3.8, span: 1.6 }
const G = 9.81
const HALF_WIDTH = 0.95

const newCar = (): SoundCar => ({
  x: 0,
  y: 0,
  z: 0,
  fx: 0,
  fz: 1,
  v: 0,
  slowing: false,
  recharging: false,
  squeal: 0,
  kerb: 0,
  minRpm: 0,
})

const frame: SoundFrame = {
  dt: 0,
  step: 0,
  act: -1,
  garage: 0,
  grid: 0,
  race: 0,
  pace: 0,
  crowd: 0,
  listener: { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0 },
  cars: [],
  lights: 0,
  lightsOut: false,
  cheer: 0,
}
const cars: SoundCar[] = []
const pose = newPose()
/** What the director remembers between frames: race time, launch clock, leader, finish. */
const memory = { raceTime: 0, live: false, launch: -1, out: false, leader: -1, finished: false, act: -1 }

function sized(count: number): SoundCar[] {
  while (cars.length < count) cars.push(newCar())
  cars.length = count
  return cars
}

/** On the grid: the eight cars in their boxes, then launching when the lights go out. */
export function gridCars(time: number, dt: number): readonly SoundCar[] {
  const [fx, fz] = forward()
  const { lit, out } = startStore.get()
  if (stage.launch < 0) memory.launch = -1
  else memory.launch = memory.launch < 0 ? stage.launch : memory.launch + dt
  const { grid } = raceDrawStore.get().draw
  return sized(GRID.slots.length).map((car, i) => {
    const reaction = grid[i]!.reaction
    const t = memory.launch
    const travel = t < 0 ? 0 : launchDistance(t, reaction)
    const [x, y, z] = placeCar(GRID.slots[i]!, travel).position
    car.x = x
    car.y = y + 0.5
    car.z = z
    car.fx = fx
    car.fz = fz
    car.v = t < 0 ? 0 : Math.min(GRID.launch.acceleration * Math.max(t - reaction, 0), 85)
    car.slowing = false
    car.recharging = false
    car.squeal = t > reaction && t < reaction + 0.6 ? 0.35 : 0
    car.kerb = 0
    car.minRpm = t >= 0 ? launchRevs(car.v) : gridRevs(time, i, lit > 0 && !out)
    return car
  })
}

/** In a race act: the cars of the recording at the playhead. */
export function raceCars(): readonly SoundCar[] {
  return sized(raceFrame.cars.length).map((car, i) => {
    const sample = raceFrame.cars[i]!
    poseAt(sample.u, sample.d, pose)
    car.x = pose.x
    car.y = pose.y + 0.5
    car.z = pose.z
    car.fx = Math.sin(pose.yaw)
    car.fz = Math.cos(pose.yaw)
    car.v = sample.v
    car.slowing = sample.slowing
    car.recharging = sample.recharging
    const lateral = (sample.v * sample.v * Math.abs(curvatureAt(sample.u))) / G
    car.squeal = Math.min(Math.max((lateral - SQUEAL.from) / SQUEAL.span, 0), 1)
    const room = roomAt(sample.u)
    const edge = Math.min(room.left - sample.d, room.right + sample.d) - HALF_WIDTH
    car.kerb = Math.min(Math.max((0.45 - edge) / 0.25, 0), 1)
    car.minRpm = launchRevs(sample.v)
    return car
  })
}

/**
 * What the film sounds like at this frame: the act on stage, the camera, the cars, the start
 * lights and how fast the race is playing. `delta` is the real time since the last frame.
 */
export function soundFrameOf(camera: Camera, time: number, delta: number): SoundFrame {
  const dt = Math.min(Math.max(delta, 1e-3), 0.1)
  const { act } = filmStore.get()
  const race = act === RACE_ACT ? currentLap() : undefined
  const live = race !== undefined && raceStore.get().live && raceFrame.cars.length === race.scenario.cars.length
  frame.dt = dt
  frame.act = act
  frame.cheer = 0

  if (act !== memory.act) {
    memory.act = act
    memory.raceTime = raceFrame.time
    memory.leader = -1
    memory.finished = false
    memory.out = false
    memory.live = false
  }

  const e = camera.matrixWorld.elements
  frame.listener.x = camera.position.x
  frame.listener.y = camera.position.y
  frame.listener.z = camera.position.z
  frame.listener.rx = e[0]!
  frame.listener.ry = e[1]!
  frame.listener.rz = e[2]!

  frame.garage = act === GARAGE_ACT ? 1 - filmClock.exit : 0
  frame.grid = act === GRID_ACT ? stage.fade : 0
  // The end card is silent: the race fades out with it.
  frame.race = live && !filmStore.get().ended ? 1 : 0
  frame.lights = 0
  frame.lightsOut = false
  frame.pace = 0
  frame.step = 0
  frame.crowd = 0

  if (act === GRID_ACT) {
    const { lit, out } = startStore.get()
    frame.lights = lit
    frame.lightsOut = out
    frame.crowd = 0.8 * stage.fade
    frame.step = dt
    if (out && !memory.out) frame.cheer = 1
    memory.out = out
    frame.cars = gridCars(time, dt)
  } else if (live && race) {
    // The first frame of a race act has no step: its time is not comparable with the last act's.
    frame.step = memory.live ? raceFrame.time - memory.raceTime : 0
    memory.raceTime = raceFrame.time
    frame.pace = frame.step / dt
    // The crowd near the camera, which is near the followed car.
    frame.crowd = crowdAt(raceFrame.cars[raceStore.get().focus]?.u ?? 0)
    frame.cars = raceCars()
    // The crowd rises when the lead changes hands, and for the chequered flag.
    const { finished } = raceStore.get()
    if (memory.leader >= 0 && raceFrame.leader !== memory.leader && frame.step > 0) frame.cheer = 0.6
    memory.leader = raceFrame.leader
    if (finished && !memory.finished) frame.cheer = 1
    memory.finished = finished
  } else {
    frame.cars = sized(0)
  }
  memory.live = live
  return frame
}
