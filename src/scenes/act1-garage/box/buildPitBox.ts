import { CylinderGeometry, type BufferGeometry } from 'three'
import { box, tube, tyre, type Vec3 } from '../../../cars/geometry/shapes'
import { mergeAll } from '../../../lib/geometry'
import { BOX, TROLLEYS, TYRE_STACKS, WHEEL_GUNS } from './layout'

/** Upright cylinder (axis Y), centred on `center`. */
function cylinderY(radius: number, height: number, center: Vec3, segments = 32): BufferGeometry {
  const geo = new CylinderGeometry(radius, radius, height, segments)
  geo.translate(...center)
  return geo
}

/** Geometry of the pit box, grouped by material: one draw call per group. */
export interface PitBoxGeometry {
  /** Graphite wall panels. */
  readonly panels: BufferGeometry
  /** Darker kick band at the foot of the walls, ceiling and structure. */
  readonly structure: BufferGeometry
  /** Accent-coloured LED lines (emissive). */
  readonly led: BufferGeometry
  /** Painted floor markings. */
  readonly paint: BufferGeometry
  /** Brushed metal: trolleys, jacks, rails, wheel guns. */
  readonly metal: BufferGeometry
  /** Tyre rubber. */
  readonly rubber: BufferGeometry
  /** Tyre blankets (fabric). */
  readonly blankets: BufferGeometry
  /** Screen bezels. */
  readonly bezels: BufferGeometry
  /** Outside: pit lane asphalt and pit wall concrete. */
  readonly concrete: BufferGeometry
  /** Outside: small white lights along the pit wall and on the far side (emissive). */
  readonly lamps: BufferGeometry
}

function walls() {
  const { halfWidth: w, back, front, height, panelWidth } = BOX
  const panels: BufferGeometry[] = []
  const structure: BufferGeometry[] = []
  const led: BufferGeometry[] = []
  const gap = 0.035
  const panelHeight = height - 0.9

  // Back wall: a row of tall panels above a kick band.
  for (let x = -w + panelWidth / 2; x < w; x += panelWidth) {
    panels.push(box([panelWidth - gap, panelHeight, 0.06], [x, 0.9 + panelHeight / 2, back + 0.03]))
  }
  // Side walls, open towards the pit lane.
  for (const side of [-1, 1] as const) {
    for (let z = back + panelWidth / 2; z < front - 0.5; z += panelWidth) {
      panels.push(box([0.06, panelHeight, panelWidth - gap], [side * (w - 0.03), 0.9 + panelHeight / 2, z]))
    }
    structure.push(box([0.08, 0.9, front - back], [side * (w - 0.04), 0.45, (front + back) / 2]))
    led.push(box([0.02, 0.03, front - back - 0.6], [side * (w - 0.075), BOX.ledHeight, (front + back) / 2 - 0.3]))
  }
  structure.push(box([w * 2, 0.9, 0.08], [0, 0.45, back + 0.04]))
  led.push(box([w * 2 - 0.4, 0.03, 0.02], [0, BOX.ledHeight, back + 0.075]))

  // Ceiling, and the header above the opening onto the pit lane.
  structure.push(box([w * 2, 0.1, front - back], [0, height + 0.05, (front + back) / 2]))
  structure.push(box([w * 2, height - BOX.openingHeight, 0.3], [0, (height + BOX.openingHeight) / 2, front]))
  led.push(box([w * 2 - 0.4, 0.03, 0.02], [0, BOX.openingHeight + 0.12, front - 0.16]))

  // Overhead rails carrying the light ramps and the wheel-gun air lines.
  for (const x of [-2.2, 2.2]) structure.push(box([0.12, 0.12, front - back - 1], [x, height - 0.35, (front + back) / 2]))
  for (let z = back + 1.5; z < front; z += 3) structure.push(box([w * 2 - 0.2, 0.08, 0.08], [0, height - 0.25, z]))

  return { panels, structure, led }
}

function floorPaint(): BufferGeometry[] {
  const y = 0.004
  const line = 0.06
  const [x0, x1, z0, z1] = [-1.55, 1.55, -3.1, 3.5]
  return [
    // Car stall outline.
    box([x1 - x0, 0.004, line], [0, y, z0]),
    box([x1 - x0, 0.004, line], [0, y, z1]),
    box([line, 0.004, z1 - z0], [x0, y, (z0 + z1) / 2]),
    box([line, 0.004, z1 - z0], [x1, y, (z0 + z1) / 2]),
    // Wheel position marks.
    ...[1.61, -1.78].flatMap((z) => [-1, 1].map((s) => box([0.5, 0.004, line], [s * 1.2, y, z]))),
    // Pit lane: fast-lane line and the line marking the garage entry.
    box([60, 0.004, 0.14], [0, y, BOX.front + 2.2]),
    box([60, 0.004, 0.1], [0, y, BOX.front + 0.15]),
  ]
}

function tyreStacks() {
  const rubber: BufferGeometry[] = []
  const blankets: BufferGeometry[] = []
  const radius = 0.36
  const width = 0.36
  for (const stack of TYRE_STACKS) {
    if (stack.blanket) {
      // Four tyres wrapped in their heating blankets: a soft-edged column.
      blankets.push(cylinderY(radius + 0.025, width * 4, [stack.x, (width * 4) / 2, stack.z], 40))
      blankets.push(cylinderY(radius - 0.05, 0.02, [stack.x, width * 4 + 0.01, stack.z], 40))
    } else {
      for (let k = 0; k < 4; k++) {
        const t = tyre(radius, 0.229, width - 0.01, 48)
        t.rotateZ(Math.PI / 2) // axis vertical: tyres lie flat
        t.translate(stack.x, width / 2 + k * width, stack.z)
        rubber.push(t)
      }
    }
  }
  return { rubber, blankets }
}

function trolleys(): BufferGeometry[] {
  const parts: BufferGeometry[] = []
  for (const t of TROLLEYS) {
    parts.push(box([0.62, 1.0, 0.66], [t.x, 0.58, t.z]))
    // Drawer fronts, slightly proud of the cabinet face.
    for (let k = 0; k < 5; k++) parts.push(box([0.02, 0.16, 0.6], [t.x - 0.32, 0.2 + k * 0.19, t.z]))
    // Castors.
    for (const dz of [-0.26, 0.26]) parts.push(cylinderY(0.04, 0.08, [t.x, 0.04, t.z + dz], 12))
  }
  // Laptop on the middle trolley, lid open towards the car.
  const mid = TROLLEYS[1]
  parts.push(box([0.24, 0.015, 0.34], [mid.x - 0.05, 1.09, mid.z]))
  parts.push(box([0.015, 0.22, 0.34], [mid.x + 0.06, 1.2, mid.z]))
  return parts
}

function jacksAndGuns(): BufferGeometry[] {
  const parts: BufferGeometry[] = []
  // Front jack parked beside the stall (out of the camera's way), rear jack behind the gearbox.
  const jx = -2.45
  parts.push(tube([[jx, 0.12, 3.3], [jx, 0.35, 4.15], [jx, 0.95, 4.85]], 0.025, 12))
  parts.push(box([0.5, 0.08, 0.18], [jx, 0.08, 3.2]))
  for (const dx of [-0.22, 0.22]) parts.push(cylinderY(0.06, 0.04, [jx + dx, 0.06, 3.15], 16))
  parts.push(tube([[0, 0.12, -3.3], [0, 0.4, -4.2], [0, 1.0, -4.9]], 0.025, 12))
  parts.push(box([0.6, 0.08, 0.2], [0, 0.08, -3.2]))

  // Wheel guns hang from the overhead rail on their coiled air lines.
  for (const g of WHEEL_GUNS) {
    parts.push(tube([[g.x, BOX.height - 0.3, g.z], [g.x + 0.05, 2.6, g.z + 0.1], [g.x, 1.55, g.z]], 0.012, 16))
    parts.push(box([0.09, 0.22, 0.09], [g.x, 1.44, g.z]))
    parts.push(cylinderY(0.03, 0.14, [g.x, 1.28, g.z], 12))
  }
  return parts
}

function outside() {
  const z0 = BOX.front
  const concrete: BufferGeometry[] = [
    // Pit wall on the far side of the pit lane, then the main straight beyond it.
    box([80, 1.05, 0.6], [0, 0.525, z0 + 11]),
    box([80, 0.1, 30], [0, -0.05, z0 + 15]),
  ]
  // Garage fronts of the neighbouring teams, to either side.
  for (const side of [-1, 1]) concrete.push(box([30, BOX.height + 1.4, 0.4], [side * (BOX.halfWidth + 15.2), (BOX.height + 1.4) / 2, z0]))

  const lamps: BufferGeometry[] = []
  // Pit wall lights, every 2 m.
  for (let x = -40; x <= 40; x += 2) lamps.push(box([0.6, 0.04, 0.05], [x, 1.07, z0 + 10.75]))
  // Floodlights on the far side of the circuit: small bright panels that bloom.
  for (let x = -60; x <= 60; x += 15) lamps.push(box([2.2, 0.9, 0.1], [x, 18, z0 + 70]))
  // Neighbouring garages: light spilling under their half-open doors.
  for (const side of [-1, 1]) lamps.push(box([24, 0.06, 0.05], [side * (BOX.halfWidth + 15.2), 0.35, z0 + 0.25]))
  return { concrete, lamps }
}

function bezels(): BufferGeometry[] {
  return [-2.3, 0, 2.3].map((x) => box([1.78, 1.04, 0.05], [x, 2.05, BOX.back + 0.085]))
}

export function buildPitBox(): PitBoxGeometry {
  const w = walls()
  const t = tyreStacks()
  const o = outside()
  return {
    panels: mergeAll(w.panels),
    structure: mergeAll(w.structure),
    led: mergeAll(w.led),
    paint: mergeAll(floorPaint()),
    metal: mergeAll([...trolleys(), ...jacksAndGuns()]),
    rubber: mergeAll(t.rubber),
    blankets: mergeAll(t.blankets),
    bezels: mergeAll(bezels()),
    concrete: mergeAll(o.concrete),
    lamps: mergeAll(o.lamps),
  }
}
