import { uiStore } from '../../app/ui-store'
import { filmClock } from '../../director/film'

/**
 * What the visitor is doing in the garage: looking around freely, looking at one part of the car
 * (a caption), or leaving for the grid.
 */
export const garageView = {
  /** Index of the caption whose part the camera shows, or −1 while the visitor looks around. */
  focus: -1,
  /** Clock time at which the visitor left for the grid, or −1. */
  leftAt: -1,
}

/** Seconds from the click to the grid: the garage lights go out, the camera pulls back. */
export const GARAGE_EXIT = 2.6

export function leaveGarage(): void {
  if (garageView.leftAt < 0) garageView.leftAt = filmClock.time
  // The opening title has had its moment: it does not come back with the garage.
  uiStore.set({ explored: true })
}
