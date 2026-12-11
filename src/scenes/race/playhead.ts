/**
 * Race time in a race act. The scroll sets where the story should be; the playhead gets there
 * at about the speed of real time, so that the cars always move like racing cars: a flick of
 * the wheel plays a second of race at full speed, then the picture eases into a freeze frame.
 */

/** How an act's progress (0–1) maps onto race time. */
export interface Timeline {
  /** Race time covered by the act, seconds. */
  readonly duration: number
  /** Act progress before the race moves (the act's opening) and after it stops (its last image). */
  readonly lead: number
  readonly tail: number
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1)

/** Race time targeted at act progress `local`. */
export function raceTimeAt(timeline: Timeline, local: number): number {
  const span = 1 - timeline.lead - timeline.tail
  return timeline.duration * clamp01((local - timeline.lead) / span)
}

/** Act progress at which the race reaches `time`: the inverse of raceTimeAt, for captions. */
export function localAtTime(timeline: Timeline, time: number): number {
  const span = 1 - timeline.lead - timeline.tail
  return timeline.lead + span * clamp01(time / timeline.duration)
}

/** Real time when the target is a third of a second ahead; up to three times as fast. */
const FOLLOW = 3
const MAX_RATE = 3

/** Moves the playhead from `current` towards `target` over `dt` seconds, never past it. */
export function stepPlayhead(current: number, target: number, dt: number): number {
  const delta = target - current
  const rate = Math.min(Math.max(delta * FOLLOW, -MAX_RATE), MAX_RATE)
  const next = current + rate * dt
  return (target - next) * delta <= 0 || Math.abs(target - next) < 1e-4 ? target : next
}
