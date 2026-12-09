import { CylinderGeometry, type BufferGeometry } from 'three'
import { box, tube, tyre, type Vec3 } from '../../../cars/geometry/shapes'
import { mergeAll } from '../../../lib/geometry'
import { BLOWER, BOX, CABINETS, CHAIRS, DESK, SCREENS, TROLLEYS, TYRE_STACKS, WHEEL_GUNS } from './layout'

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
  /** Safety red: fire extinguishers. */
  readonly signal: BufferGeometry
  /** White task-light strips above the wall cabinets (emissive). */
  readonly task: BufferGeometry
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

/** A frame behind every screen, set back along the direction it faces. */
function bezels(): BufferGeometry[] {
  return SCREENS.map((s) => {
    const frame = box([s.width + 0.08, s.height + 0.08, 0.05], [0, 0, -0.035])
    frame.rotateY(s.facing)
    frame.translate(s.x, s.y, s.z)
    return frame
  })
}

/** Engineers' desk, chairs, monitor stands, wall cabinets, cooling blower, extinguishers, cables. */
function furniture() {
  const panels: BufferGeometry[] = []
  const structure: BufferGeometry[] = []
  const metal: BufferGeometry[] = []
  const rubber: BufferGeometry[] = []
  const signal: BufferGeometry[] = []
  const task: BufferGeometry[] = []

  // Desk: top, modesty panel, legs.
  panels.push(box([DESK.width, 0.04, DESK.depth], [0, DESK.height, DESK.z]))
  structure.push(box([DESK.width - 0.1, 0.5, 0.03], [0, DESK.height - 0.3, DESK.z - DESK.depth / 2 + 0.05]))
  for (const x of [-1, 1]) structure.push(box([0.05, DESK.height, DESK.depth - 0.1], [(x * (DESK.width - 0.1)) / 2, DESK.height / 2, DESK.z]))
  // Monitor stands on the desk.
  for (const s of SCREENS.filter((spot) => spot.z > BOX.back + 0.2 && spot.y < 1.5)) {
    metal.push(box([0.05, s.y - DESK.height - 0.1, 0.04], [s.x, (s.y + DESK.height) / 2 - 0.05, s.z - 0.06]))
    metal.push(box([0.22, 0.015, 0.16], [s.x, DESK.height + 0.028, s.z - 0.04]))
  }
  // Hanging TVs: two rods up to the overhead rail.
  for (const s of SCREENS.filter((spot) => spot.y > 3)) {
    const top = s.y + s.height / 2
    for (const dx of [-0.3, 0.3]) metal.push(box([0.03, BOX.height - 0.4 - top, 0.03], [s.x + dx, (top + BOX.height - 0.4) / 2, s.z]))
  }
  // Keyboards.
  for (const c of CHAIRS) structure.push(box([0.42, 0.02, 0.14], [c.x, DESK.height + 0.03, DESK.z + 0.16]))

  // Office chairs: seat, backrest behind the engineer (they face the wall), gas lift, five-star base.
  for (const c of CHAIRS) {
    structure.push(box([0.48, 0.07, 0.46], [c.x, 0.44, c.z - 0.1]))
    structure.push(box([0.44, 0.52, 0.06], [c.x, 0.78, c.z + 0.17]))
    metal.push(cylinderY(0.025, 0.36, [c.x, 0.23, c.z - 0.08], 10))
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      metal.push(tube([[c.x, 0.06, c.z - 0.08], [c.x + Math.sin(a) * 0.3, 0.05, c.z - 0.08 + Math.cos(a) * 0.3]], 0.015, 4))
    }
  }

  // Lower cabinets along the side walls: body, drawer handles, metal worktop.
  for (const cab of CABINETS) {
    const x = cab.side * (BOX.halfWidth - 0.36)
    const length = cab.to - cab.from
    panels.push(box([0.58, 0.9, length], [x, 0.47, (cab.from + cab.to) / 2]))
    metal.push(box([0.62, 0.035, length + 0.02], [x, 0.935, (cab.from + cab.to) / 2]))
    for (let z = cab.from + 0.3; z < cab.to - 0.1; z += 0.6) {
      for (const y of [0.3, 0.58, 0.8]) metal.push(box([0.02, 0.02, 0.3], [x - cab.side * 0.3, y, z]))
    }
    // Shelf above the worktop, with a light strip underneath it.
    const wallX = cab.side * (BOX.halfWidth - 0.2)
    structure.push(box([0.34, 0.04, length], [wallX, 1.9, (cab.from + cab.to) / 2]))
    task.push(box([0.06, 0.012, length - 0.2], [wallX - cab.side * 0.08, 1.874, (cab.from + cab.to) / 2]))
  }

  // Cooling blower on castors, its flexible duct plugged into the left sidepod.
  structure.push(box([0.55, 0.62, 0.5], [BLOWER.x, 0.4, BLOWER.z]))
  metal.push(cylinderY(0.2, 0.02, [BLOWER.x, 0.72, BLOWER.z], 24))
  for (const dx of [-0.2, 0.2]) for (const dz of [-0.17, 0.17]) rubber.push(cylinderY(0.04, 0.06, [BLOWER.x + dx, 0.04, BLOWER.z + dz], 10))
  const [ix, iy, iz] = BLOWER.inlet
  rubber.push(
    tube(
      [
        [BLOWER.x + 0.3, 0.45, BLOWER.z],
        [BLOWER.x + 0.9, 0.25, BLOWER.z + 0.2],
        [ix - 0.7, 0.3, iz - 0.1],
        [ix - 0.12, iy - 0.02, iz],
        [ix, iy, iz],
      ],
      0.085,
      48,
    ),
  )

  // Fire extinguishers by the door.
  for (const side of [-1, 1]) {
    const x = side * (BOX.halfWidth - 0.4)
    signal.push(cylinderY(0.085, 0.5, [x, 0.3, BOX.front - 0.7], 20))
    metal.push(cylinderY(0.03, 0.08, [x, 0.59, BOX.front - 0.7], 10))
    metal.push(box([0.2, 0.03, 0.04], [x, 0.03, BOX.front - 0.7]))
  }

  // Power and data cables across the floor, from the desk to the wall.
  rubber.push(tube([[-1.5, 0.014, DESK.z + 0.3], [-2.6, 0.014, DESK.z + 1.0], [-4.2, 0.014, DESK.z + 1.1], [-6.9, 0.014, DESK.z + 0.8]], 0.014, 32))
  rubber.push(tube([[1.4, 0.014, DESK.z + 0.35], [2.9, 0.014, DESK.z + 1.3], [5.4, 0.014, DESK.z + 1.0], [6.9, 0.014, DESK.z + 1.2]], 0.014, 32))

  return { panels, structure, metal, rubber, signal, task }
}

export function buildPitBox(): PitBoxGeometry {
  const w = walls()
  const t = tyreStacks()
  const o = outside()
  const f = furniture()
  return {
    panels: mergeAll([...w.panels, ...f.panels]),
    structure: mergeAll([...w.structure, ...f.structure]),
    led: mergeAll(w.led),
    paint: mergeAll(floorPaint()),
    metal: mergeAll([...trolleys(), ...jacksAndGuns(), ...f.metal]),
    rubber: mergeAll([...t.rubber, ...f.rubber]),
    blankets: mergeAll(t.blankets),
    bezels: mergeAll(bezels()),
    concrete: mergeAll(o.concrete),
    lamps: mergeAll(o.lamps),
    signal: mergeAll(f.signal),
    task: mergeAll(f.task),
  }
}
