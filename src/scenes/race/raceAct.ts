import type { Caption } from '../../director/director'
import type { ZoneId } from '../circuit/zones'
import type { Timeline } from './playhead'
import type { RaceShot } from './raceCamera'
import type { Scenario } from './sim'

/** A race act: a stretch of race, how it is filmed, and what is said over it. */
export interface RaceAct {
  /** Index of the act in the film (ACTS). */
  readonly act: number
  /** Circuit zones in view in this act's shots. */
  readonly zones: readonly ZoneId[]
  readonly scenario: Scenario
  readonly timeline: Timeline
  readonly shots: readonly RaceShot[]
  readonly captions: readonly Caption[]
  /** Lap shown in the HUD. */
  readonly lap: number
  /** The car the HUD's speed reads and the sun's shadows follow. */
  readonly hero: number
  /** Distance of the finish line, when the act ends the race. */
  readonly finish?: number
  /** How far dusk has gone: 0 as on the grid, 1 the last light of the day. */
  readonly dusk: number
}

/** A caption timed in race seconds; `from` below 0 opens it with the act. */
export interface RaceCaption extends Omit<Caption, 'from' | 'to'> {
  readonly from: number
  readonly to: number
}

/** Converts captions timed in race seconds into act progress, through the act's timeline. */
export function timedCaptions(timeline: Timeline, captions: readonly RaceCaption[]): Caption[] {
  const span = 1 - timeline.lead - timeline.tail
  const at = (time: number) => (time < 0 ? 0 : time >= timeline.duration ? 1 : timeline.lead + (span * time) / timeline.duration)
  return captions.map((c) => ({ ...c, from: at(c.from), to: at(c.to) }))
}
