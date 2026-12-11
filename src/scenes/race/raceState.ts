import { Vector3 } from 'three'
import { createStore } from '../../lib/store'
import { newSample, type CarSample } from './sim'

/**
 * Per-frame state of the race act on stage, mutated outside React by its frame loop and read by
 * its components (like the director's frame values).
 */
export const raceFrame = {
  /** Race time shown, seconds from the start of the act's stretch. */
  time: 0,
  /** The cars at that time, in the order of the act's scenario. */
  cars: [] as CarSample[],
  /** Where the hero car is: the sun's shadows follow it. */
  hero: new Vector3(),
  /** Index of the car in the lead. */
  leader: 0,
  /** Distance of the leader past the finish line (metres; negative before it), or null. */
  pastLine: null as number | null,
}

/** Makes sure raceFrame holds one sample per car. */
export function sizeRaceFrame(count: number): void {
  while (raceFrame.cars.length < count) raceFrame.cars.push(newSample())
  raceFrame.cars.length = count
}

/** A line of the timing tower: a car of the act, in race order. */
export interface TowerRow {
  /** Index of the car in the act's scenario. */
  readonly car: number
  readonly team: string
  /** Seconds behind the leader (0 for the leader). */
  readonly gap: number
}

/** For the HUD: changes a few times per second, not every frame. */
export const raceStore = createStore({
  /** Race order with the gaps, refreshed a few times a second. */
  tower: [] as readonly TowerRow[],
  /** Index of the car the camera follows (the HUD's speed is this car's). */
  focus: 0,
  /** A race act is on stage. */
  live: false,
  lap: 0,
  /** Speed of the followed car, km/h, and its team. */
  speed: 0,
  team: '',
  /** Leader's team, and the gap to the second car in seconds (hundredths; −1 when not known). */
  leader: '',
  gap: 0,
  /** The followed car is in Overtake Mode. */
  overtake: false,
  /** The leader has taken the chequered flag. */
  finished: false,
})
