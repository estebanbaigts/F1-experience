import type { RaceAct } from './raceAct'
import { simulate, type Recording } from './sim'

const recordings = new WeakMap<RaceAct, Recording>()

/** The act's race, simulated once on first use (a few milliseconds), then kept. */
export function recordingOf(race: RaceAct): Recording {
  let rec = recordings.get(race)
  if (!rec) {
    rec = simulate(race.scenario)
    recordings.set(race, rec)
  }
  return rec
}
