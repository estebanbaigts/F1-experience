import { GRID } from '../../act2-grid/config'
import { placeCar } from '../../act2-grid/grid'
import { LAP, locateOnLine } from '../track'

/**
 * The cars of Act II's grid, as seen from the racing line: distance before the gantry (negative)
 * and lateral offset. The race of Act III starts exactly where Act II left the cars.
 */
export const GRID_START = GRID.slots.map((slot) => {
  const { position } = placeCar(slot)
  const { u, d } = locateOnLine(position[0], position[2])
  return { team: slot.team, u: u > LAP / 2 ? u - LAP : u, d }
})
