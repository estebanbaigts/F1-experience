import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loft, type Section } from './geometry/loft'
import {
  box,
  cylinderX,
  plate,
  rimFace,
  sidePlate,
  strut,
  tube,
  tyre,
  wingElement,
  type Vec3,
} from './geometry/shapes'

/**
 * APEX-26: the project's own car, built to the 2026 dimensional limits.
 * It is an interpretation, not a copy of any team's car.
 *
 * Car space: metres, X lateral (+X = right side seen from the cockpit… mirrored for the viewer),
 * Y up (ground at 0), Z longitudinal with the nose towards +Z.
 */
export const SPEC = {
  /** 2026 maximum wheelbase (was 3600 mm). */
  wheelbase: 3.4,
  /** 2026 maximum width (was 2000 mm). */
  width: 1.9,
  frontAxleZ: 1.9,
  rearAxleZ: -1.5,
  tyreRadius: 0.36,
  rimRadius: 0.229, // 18-inch rim
  /** 2026 tyre widths: 280 mm front, 375 mm rear. */
  frontTyreWidth: 0.28,
  rearTyreWidth: 0.375,
} as const

export const WHEEL_POSITIONS: readonly { readonly position: Vec3; readonly front: boolean; readonly left: boolean }[] = [
  { position: [SPEC.width / 2 - SPEC.frontTyreWidth / 2, SPEC.tyreRadius, SPEC.frontAxleZ], front: true, left: false },
  { position: [-(SPEC.width / 2 - SPEC.frontTyreWidth / 2), SPEC.tyreRadius, SPEC.frontAxleZ], front: true, left: true },
  { position: [SPEC.width / 2 - SPEC.rearTyreWidth / 2, SPEC.tyreRadius, SPEC.rearAxleZ], front: false, left: false },
  { position: [-(SPEC.width / 2 - SPEC.rearTyreWidth / 2), SPEC.tyreRadius, SPEC.rearAxleZ], front: false, left: true },
]

const SPINE: Section[] = [
  { z: 2.82, halfWidth: 0.035, top: 0.235, bottom: 0.19, exponent: 2.2 },
  { z: 2.55, halfWidth: 0.09, top: 0.3, bottom: 0.165 },
  { z: 2.2, halfWidth: 0.13, top: 0.385, bottom: 0.15 },
  { z: 1.85, halfWidth: 0.17, top: 0.47, bottom: 0.13 },
  { z: 1.45, halfWidth: 0.215, top: 0.565, bottom: 0.1, exponent: 2.8 },
  { z: 1.05, halfWidth: 0.255, top: 0.635, bottom: 0.08, exponent: 3 },
  { z: 0.65, halfWidth: 0.285, top: 0.655, bottom: 0.07, exponent: 3 },
  { z: 0.3, halfWidth: 0.3, top: 0.63, bottom: 0.07, exponent: 3 },
  { z: -0.02, halfWidth: 0.3, top: 0.68, bottom: 0.07, exponent: 3, topPinch: 0.8 },
  { z: -0.3, halfWidth: 0.28, top: 0.96, bottom: 0.07, waist: 0.4, exponent: 2.6, topPinch: 0.32 },
  { z: -0.6, halfWidth: 0.26, top: 0.92, bottom: 0.08, waist: 0.38, exponent: 2.6, topPinch: 0.42 },
  { z: -1.0, halfWidth: 0.22, top: 0.73, bottom: 0.1, waist: 0.34, exponent: 2.6, topPinch: 0.55 },
  { z: -1.4, halfWidth: 0.16, top: 0.56, bottom: 0.13, exponent: 2.6, topPinch: 0.7 },
  { z: -1.78, halfWidth: 0.11, top: 0.45, bottom: 0.18 },
  { z: -2.06, halfWidth: 0.07, top: 0.39, bottom: 0.22 },
]

function sidepod(side: 1 | -1): Section[] {
  const s = (z: number, cx: number, halfWidth: number, top: number, bottom: number, waist?: number): Section => ({
    z,
    centerX: cx * side,
    halfWidth,
    top,
    bottom,
    waist,
    exponent: 3.2,
  })
  return [
    s(0.98, 0.5, 0.15, 0.55, 0.14, 0.42),
    s(0.7, 0.5, 0.2, 0.58, 0.1, 0.4),
    s(0.2, 0.48, 0.2, 0.55, 0.1, 0.36),
    s(-0.4, 0.42, 0.17, 0.44, 0.1, 0.3),
    s(-0.9, 0.33, 0.11, 0.33, 0.11, 0.24),
    s(-1.2, 0.27, 0.07, 0.28, 0.13, 0.22),
  ]
}

const mirrorX = (outline: [number, number][]): [number, number][] => [
  ...outline,
  ...outline
    .slice()
    .reverse()
    .map(([x, z]): [number, number] => [-x, z]),
]

export interface Apex26Geometry {
  /** Painted bodywork: receives the livery shader. */
  readonly paint: BufferGeometry
  /** Exposed carbon: floor, wings, suspension. */
  readonly carbon: BufferGeometry
  /** Deep black: intakes, cockpit opening, gaps. */
  readonly black: BufferGeometry
  /** Accent-coloured details: endplate tips, T-camera, helmet stripe. */
  readonly accent: BufferGeometry
  readonly helmet: BufferGeometry
  readonly visor: BufferGeometry
  /** Red rain light, emissive. */
  readonly light: BufferGeometry
  readonly front: WheelGeometry
  readonly rear: WheelGeometry
}

export interface WheelGeometry {
  readonly tyre: BufferGeometry
  readonly rim: BufferGeometry
  /** Compound band on the outer sidewall. */
  readonly band: BufferGeometry
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  // Extrusions are non-indexed, lofts and primitives are indexed: normalise before merging.
  const prepared = parts.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g
    if (flat !== g) g.dispose()
    return flat
  })
  const merged = mergeGeometries(prepared, false)
  prepared.forEach((g) => g.dispose())
  if (!merged) throw new Error('Unable to merge car geometry: attribute mismatch')
  return merged
}

function wheel(width: number): WheelGeometry {
  const { tyreRadius: r, rimRadius } = SPEC
  const tyreGeo = tyre(r, rimRadius, width)
  const rim = merge([
    rimFace(rimRadius * 0.98, 0.05, 10, 0.03),
    cylinderX(rimRadius * 0.99, width * 0.86, [-width * 0.43, 0, 0], 48),
    cylinderX(0.045, 0.06, [0.02, 0, 0], 16),
  ])
  // Thin ring on the outer sidewall, like a compound marking.
  const band = tyre(r * 0.86, r * 0.84, width + 0.006, 72)
  return { tyre: tyreGeo, rim, band }
}

export function buildApex26(): Apex26Geometry {
  const spine = loft(SPINE, { radial: 64, perSpan: 8 })
  const podR = loft(sidepod(1), { radial: 40, perSpan: 6 })
  const podL = loft(sidepod(-1), { radial: 40, perSpan: 6 })

  // Halo: horseshoe ring around the cockpit plus the central front pillar.
  const halo = tube(
    [
      [-0.26, 0.66, -0.06],
      [-0.29, 0.76, 0.12],
      [-0.25, 0.8, 0.38],
      [-0.12, 0.81, 0.56],
      [0, 0.81, 0.6],
      [0.12, 0.81, 0.56],
      [0.25, 0.8, 0.38],
      [0.29, 0.76, 0.12],
      [0.26, 0.66, -0.06],
    ],
    0.024,
    80,
  )
  const haloPillar = tube(
    [
      [0, 0.81, 0.6],
      [0, 0.75, 0.7],
      [0, 0.66, 0.78],
    ],
    0.02,
    16,
  )

  const engineFin = sidePlate(
    [
      [-0.55, 0.9],
      [-1.75, 0.6],
      [-1.75, 0.5],
      [-0.6, 0.8],
    ],
    0,
    0.008,
  )

  const paint = merge([spine.body, podR.body, podL.body, halo, haloPillar, engineFin])

  // Floor: wide plank under the car, narrowing in front of the rear tyres.
  const floor = plate(
    mirrorX([
      [0.22, 1.5],
      [0.58, 1.05],
      [0.76, 0.7],
      [0.76, -0.9],
      [0.6, -1.12],
      [0.52, -1.25],
      [0.5, -1.95],
      [0.22, -2.0],
    ]),
    0.035,
    0.022,
  )

  // Diffuser ramp under the gearbox.
  const diffuser = merge([
    strut([0, 0.05, -1.3], [0, 0.26, -2.05], 0.9, 0.012),
    sidePlate(
      [
        [-1.3, 0.05],
        [-2.05, 0.05],
        [-2.05, 0.3],
      ],
      0.45,
      0.01,
    ),
    sidePlate(
      [
        [-1.3, 0.05],
        [-2.05, 0.05],
        [-2.05, 0.3],
      ],
      -0.45,
      0.01,
    ),
  ])

  // Front wing: three elements, narrower than the 2022–2025 wings.
  const frontWing = merge([
    wingElement({ chord: 0.3, span: 1.78, leadingEdge: [0, 0.075, 2.98], angle: 0.04 }),
    wingElement({ chord: 0.17, span: 1.62, leadingEdge: [0, 0.135, 2.72], angle: 0.32, thickness: 0.1 }),
    wingElement({ chord: 0.12, span: 1.46, leadingEdge: [0, 0.205, 2.6], angle: 0.55, thickness: 0.09 }),
  ])
  const frontEndplate = (x: number) =>
    sidePlate(
      [
        [3.0, 0.06],
        [2.52, 0.06],
        [2.48, 0.3],
        [2.66, 0.31],
        [2.95, 0.18],
      ],
      x,
      0.012,
    )

  // Rear wing: main plane + flap (the active element of 2026), endplates, swan-neck pylon, beam wing.
  const rearWing = merge([
    wingElement({ chord: 0.3, span: 0.96, leadingEdge: [0, 0.82, -1.98], angle: 0.12 }),
    wingElement({ chord: 0.2, span: 0.96, leadingEdge: [0, 0.9, -2.22], angle: 0.5, thickness: 0.1 }),
    wingElement({ chord: 0.16, span: 0.78, leadingEdge: [0, 0.34, -1.98], angle: 0.15 }),
    strut([0, 0.42, -1.85], [0, 0.9, -2.02], 0.02, 0.09),
  ])
  const rearEndplate = (x: number) =>
    sidePlate(
      [
        [-1.95, 0.64],
        [-2.38, 0.6],
        [-2.42, 1.02],
        [-2.02, 1.0],
      ],
      x,
      0.012,
    )

  const wheelInner = (front: boolean) => (front ? SPEC.width / 2 - SPEC.frontTyreWidth : SPEC.width / 2 - SPEC.rearTyreWidth)
  const suspension: BufferGeometry[] = []
  for (const side of [1, -1] as const) {
    const fx = (wheelInner(true) + 0.02) * side
    const fz = SPEC.frontAxleZ
    suspension.push(
      strut([0.16 * side, 0.43, fz + 0.2], [fx, 0.5, fz], 0.05),
      strut([0.16 * side, 0.43, fz - 0.25], [fx, 0.5, fz], 0.05),
      strut([0.12 * side, 0.2, fz + 0.25], [fx, 0.22, fz], 0.05),
      strut([0.12 * side, 0.2, fz - 0.3], [fx, 0.22, fz], 0.05),
      strut([0.15 * side, 0.45, fz - 0.05], [fx * 0.92, 0.24, fz - 0.02], 0.03),
    )
    const rx = (wheelInner(false) + 0.02) * side
    const rz = SPEC.rearAxleZ
    suspension.push(
      strut([0.12 * side, 0.45, rz + 0.25], [rx, 0.5, rz], 0.05),
      strut([0.12 * side, 0.45, rz - 0.2], [rx, 0.5, rz], 0.05),
      strut([0.1 * side, 0.2, rz + 0.3], [rx, 0.22, rz], 0.05),
      strut([0.1 * side, 0.2, rz - 0.25], [rx, 0.22, rz], 0.05),
      // Mirrors on stalks.
      strut([0.27 * side, 0.6, 0.62], [0.42 * side, 0.68, 0.6], 0.02, 0.012),
    )
  }

  const carbon = merge([
    floor,
    diffuser,
    frontWing,
    frontEndplate(0.89),
    frontEndplate(-0.89),
    rearWing,
    rearEndplate(0.48),
    rearEndplate(-0.48),
    ...suspension,
    box([0.12, 0.06, 0.04], [0.46, 0.69, 0.59]),
    box([0.12, 0.06, 0.04], [-0.46, 0.69, 0.59]),
  ])

  const black = merge([
    spine.caps,
    podR.caps,
    podL.caps,
    // Cockpit opening and airbox intake.
    plate(
      [
        [0.19, 0.6],
        [0.24, 0.3],
        [0.24, -0.05],
        [-0.24, -0.05],
        [-0.24, 0.3],
        [-0.19, 0.6],
      ],
      0.64,
      0.03,
    ),
    box([0.2, 0.16, 0.02], [0, 0.86, -0.19]),
    // Steering wheel silhouette.
    box([0.26, 0.1, 0.03], [0, 0.66, 0.5]),
  ])

  const accent = merge([
    // T-camera on top of the airbox.
    box([0.075, 0.04, 0.13], [0, 0.985, -0.32]),
    box([0.014, 0.12, 0.52], [0.895, 0.2, 2.74]),
    box([0.014, 0.12, 0.52], [-0.895, 0.2, 2.74]),
    box([0.014, 0.05, 0.4], [0.48, 0.995, -2.22]),
    box([0.014, 0.05, 0.4], [-0.48, 0.995, -2.22]),
  ])

  return {
    paint,
    carbon,
    black,
    accent,
    helmet: helmetGeometry(),
    visor: visorGeometry(),
    light: box([0.1, 0.05, 0.02], [0, 0.31, -2.075]),
    front: wheel(SPEC.frontTyreWidth),
    rear: wheel(SPEC.rearTyreWidth),
  }
}

const HELMET_CENTER: Vec3 = [0, 0.74, 0.16]

function helmetGeometry(): BufferGeometry {
  const { body, caps } = loft(
    [
      { z: HELMET_CENTER[2] + 0.14, halfWidth: 0.03, top: 0.76, bottom: 0.7, exponent: 2 },
      { z: HELMET_CENTER[2] + 0.09, halfWidth: 0.11, top: 0.83, bottom: 0.66, exponent: 2 },
      { z: HELMET_CENTER[2], halfWidth: 0.135, top: 0.86, bottom: 0.64, exponent: 2 },
      { z: HELMET_CENTER[2] - 0.1, halfWidth: 0.12, top: 0.83, bottom: 0.65, exponent: 2 },
      { z: HELMET_CENTER[2] - 0.15, halfWidth: 0.04, top: 0.77, bottom: 0.7, exponent: 2 },
    ],
    { radial: 40, perSpan: 6 },
  )
  caps.dispose()
  return body
}

function visorGeometry(): BufferGeometry {
  return box([0.2, 0.05, 0.02], [HELMET_CENTER[0], 0.78, HELMET_CENTER[2] + 0.125])
}
