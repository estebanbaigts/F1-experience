/**
 * How a race act's captions, written in act progress (0–1), map onto race time. The race itself
 * plays in real time on the film's clock (director/film.ts).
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
