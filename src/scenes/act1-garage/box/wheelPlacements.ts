import { Matrix4, Quaternion, Vector3 } from 'three'
import { WHEEL_STACKS } from './layout'

/** Each wheel turns this much from the one below: rims and valves never line up. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
/** How far a wheel may sit off its stack's axis, in metres: stacked by hand, not by a machine. */
const SLACK = 0.012

/**
 * Where each spare wheel lies, for a wheel model `height` metres tall standing on y = 0 with its
 * axis vertical: one matrix per wheel, stack after stack, bottom to top.
 */
export function wheelPlacements(height: number, stacks: readonly { x: number; z: number; wheels: number }[] = WHEEL_STACKS): Matrix4[] {
  const placements: Matrix4[] = []
  const turn = new Quaternion()
  const up = new Vector3(0, 1, 0)
  let n = 0
  for (const stack of stacks) {
    for (let k = 0; k < stack.wheels; k++, n++) {
      const offset = new Vector3(Math.sin(n * 12.9898) * SLACK, k * height, Math.cos(n * 78.233) * SLACK)
      turn.setFromAxisAngle(up, n * GOLDEN_ANGLE)
      placements.push(new Matrix4().compose(offset.add(new Vector3(stack.x, 0, stack.z)), turn, new Vector3(1, 1, 1)))
    }
  }
  return placements
}
