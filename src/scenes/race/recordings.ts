import type { RaceAct } from './raceAct'
import { simulate, type Recording } from './sim'

const recordings = new WeakMap<RaceAct, Recording>()

/** The race's recording: simulated once on first use, then kept. */
export function recordingOf(race: RaceAct): Recording {
  let rec = recordings.get(race)
  if (!rec) {
    rec = simulate(race.scenario)
    recordings.set(race, rec)
  }
  return rec
}

/** Keeps a recording already simulated for `race`. */
export function keepRecording(race: RaceAct, rec: Recording): void {
  recordings.set(race, rec)
}
