import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'

export type Vec3 = readonly [number, number, number]

/**
 * Cambered airfoil profile, leading edge at the origin, chord along +u.
 * Simplified NACA 4-digit thickness distribution.
 */
export function airfoilShape(chord: number, thickness = 0.12, camber = 0.06, points = 24): Shape {
  const upper: Vector2[] = []
  const lower: Vector2[] = []
  for (let i = 0; i <= points; i++) {
    const x = (1 - Math.cos((i / points) * Math.PI)) / 2 // cosine spacing: denser at the edges
    const yt = 5 * thickness * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4)
    const yc = camber * 4 * x * (1 - x)
    upper.push(new Vector2(x * chord, (yc + yt) * chord))
    lower.push(new Vector2(x * chord, (yc - yt) * chord))
  }
  const shape = new Shape()
  shape.moveTo(upper[0]!.x, upper[0]!.y)
  upper.slice(1).forEach((p) => shape.lineTo(p.x, p.y))
  lower.reverse().slice(1).forEach((p) => shape.lineTo(p.x, p.y))
  shape.closePath()
  return shape
}

export interface WingElement {
  readonly chord: number
  readonly span: number
  /** Leading edge position (centre of the span). */
  readonly leadingEdge: Vec3
  /** Angle of attack in radians; positive raises the trailing edge (downforce for an inverted wing). */
  readonly angle: number
  readonly thickness?: number
  readonly camber?: number
}

/** Wing element spanning X, chord running towards -Z (backwards). */
export function wingElement({ chord, span, leadingEdge, angle, thickness, camber }: WingElement): BufferGeometry {
  // Inverted camber: race car wings push down.
  const geo = new ExtrudeGeometry(airfoilShape(chord, thickness, -(camber ?? 0.06)), {
    depth: span,
    bevelEnabled: false,
    curveSegments: 1,
  })
  // Shape space (u chord, v height, w extrusion) → car space (x = w, y = v, z = -u).
  geo.applyMatrix4(new Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1))
  geo.applyMatrix4(new Matrix4().makeRotationX(angle))
  geo.translate(leadingEdge[0] - span / 2, leadingEdge[1], leadingEdge[2])
  return geo
}

/** Flat plate defined by an outline in the XZ plane, `thickness` thick, bottom at `y`. */
export function plate(outline: readonly [number, number][], y: number, thickness: number): BufferGeometry {
  // Shape v = -z so that the mapping below is a rotation (no mirroring, faces stay outward).
  const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)))
  const geo = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  // Shape space (u, v, w) → car space (x = u, y = w, z = -v).
  geo.applyMatrix4(new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1))
  geo.translate(0, y, 0)
  return geo
}

/** Vertical plate (endplate) defined by an outline in the ZY plane, centred on `x`. */
export function sidePlate(outline: readonly [number, number][], x: number, thickness: number): BufferGeometry {
  const shape = new Shape(outline.map(([z, y]) => new Vector2(z, y)))
  const geo = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  // Shape space (u, v, w) → car space (x = -w, y = v, z = u): a proper rotation.
  geo.applyMatrix4(new Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
  geo.translate(x + thickness / 2, 0, 0)
  return geo
}

/** Aerofoil-section strut (suspension arm) between two points. */
export function strut(from: Vec3, to: Vec3, width = 0.045, depth = 0.014): BufferGeometry {
  const a = new Vector3(...from)
  const b = new Vector3(...to)
  const length = a.distanceTo(b)
  const geo = new BoxGeometry(width, length, depth)
  const dir = b.clone().sub(a).normalize()
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir))
  const mid = a.add(b).multiplyScalar(0.5)
  geo.translate(mid.x, mid.y, mid.z)
  return geo
}

export function tube(points: readonly Vec3[], radius: number, segments = 64): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal')
  return new TubeGeometry(curve, segments, radius, 12, false)
}

export function box(size: Vec3, center: Vec3): BufferGeometry {
  const geo = new BoxGeometry(...size)
  geo.translate(...center)
  return geo
}

export function cylinderX(radius: number, length: number, center: Vec3, segments = 32): BufferGeometry {
  const geo = new CylinderGeometry(radius, radius, length, segments)
  geo.rotateZ(Math.PI / 2)
  geo.translate(...center)
  return geo
}

/** Tyre around the X axis, centred on the origin. */
export function tyre(radius: number, rimRadius: number, width: number, segments = 72): BufferGeometry {
  const half = width / 2
  const shoulder = 0.045
  const profile: Vector2[] = []
  // Sidewall from the rim bead outwards, with a slight bulge.
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    const r = rimRadius + (radius - shoulder - rimRadius) * t
    profile.push(new Vector2(r, -half * (0.92 + 0.08 * t) - Math.sin(t * Math.PI) * 0.012))
  }
  // Rounded shoulder (quarter circle) into the tread.
  for (let i = 1; i <= 6; i++) {
    const phi = -Math.PI / 2 + (i / 6) * (Math.PI / 2)
    profile.push(new Vector2(radius - shoulder + Math.cos(phi) * shoulder, -half + shoulder + Math.sin(phi) * shoulder))
  }
  const mirrored = profile
    .slice()
    .reverse()
    .map((p) => new Vector2(p.x, -p.y))
  const geo = new LatheGeometry([...profile, ...mirrored], segments)
  geo.rotateZ(Math.PI / 2)
  return geo
}

/** Spoked rim face: a disc with `spokes` cut-outs, extruded towards -X. */
export function rimFace(radius: number, hub: number, spokes: number, depth: number): BufferGeometry {
  const outer = new Shape()
  outer.absarc(0, 0, radius, 0, Math.PI * 2, false)
  const gap = (Math.PI * 2) / spokes
  for (let i = 0; i < spokes; i++) {
    const a0 = i * gap + gap * 0.22
    const a1 = (i + 1) * gap - gap * 0.22
    const hole = new Shape()
    hole.absarc(0, 0, radius * 0.86, a0, a1, false)
    hole.absarc(0, 0, hub * 1.35, a1 - gap * 0.12, a0 + gap * 0.12, true)
    hole.closePath()
    outer.holes.push(hole)
  }
  const geo = new ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 48 })
  // Disc in the YZ plane, facing +X.
  geo.rotateY(Math.PI / 2)
  geo.translate(-depth, 0, 0)
  return geo
}
