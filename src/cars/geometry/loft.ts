import { BufferGeometry, Float32BufferAttribute } from 'three'

/**
 * A cross-section of a lofted body, in car space (metres).
 * Axes: X lateral, Y up, Z longitudinal (nose towards +Z).
 */
export interface Section {
  readonly z: number
  readonly halfWidth: number
  readonly top: number
  readonly bottom: number
  /** Height of the widest point. Defaults to the middle of top and bottom. */
  readonly waist?: number
  /** Superellipse exponent: 2 = ellipse, higher = boxier. */
  readonly exponent?: number
  /** Width multiplier at the very top (1 = no pinch). Shapes airboxes and engine covers. */
  readonly topPinch?: number
  readonly centerX?: number
}

type Numeric = Exclude<keyof Section, 'z'>
const DEFAULTS = { exponent: 2.5, topPinch: 1, centerX: 0 } as const

function value(s: Section, key: Numeric): number {
  if (key === 'waist') return s.waist ?? (s.top + s.bottom) / 2
  return s[key] ?? DEFAULTS[key as keyof typeof DEFAULTS]
}

/** Uniform Catmull-Rom between p1 and p2, with clamped end tangents. */
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}

const KEYS: readonly Numeric[] = ['halfWidth', 'top', 'bottom', 'waist', 'exponent', 'topPinch', 'centerX']

/** Resamples the sections into `perSpan` smooth steps between each pair. */
export function interpolateSections(sections: readonly Section[], perSpan: number): Section[] {
  if (sections.length < 2) throw new Error('A loft needs at least two sections')
  for (let i = 1; i < sections.length; i++) {
    if (sections[i]!.z >= sections[i - 1]!.z) throw new Error('Sections must be ordered from nose (+Z) to tail (-Z)')
  }
  const at = (i: number) => sections[Math.min(Math.max(i, 0), sections.length - 1)]!
  const out: Section[] = []
  for (let i = 0; i < sections.length - 1; i++) {
    const steps = i === sections.length - 2 ? perSpan + 1 : perSpan
    for (let s = 0; s < steps; s++) {
      const t = s / perSpan
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const sample: Record<string, number> = { z: p1.z + (p2.z - p1.z) * t }
      for (const key of KEYS) sample[key] = catmullRom(value(p0, key), value(p1, key), value(p2, key), value(p3, key), t)
      out.push(sample as unknown as Section)
    }
  }
  return out
}

/** Point on a section outline. `angle` 0 = outer right, π/2 = top, -π/2 = bottom. */
export function sectionPoint(s: Section, angle: number): [number, number] {
  const c = Math.cos(angle)
  const sn = Math.sin(angle)
  const e = 2 / value(s, 'exponent')
  const sx = Math.sign(c) * Math.abs(c) ** e
  const sy = Math.abs(sn) ** e
  const waist = value(s, 'waist')
  const pinch = sn > 0 ? 1 + (value(s, 'topPinch') - 1) * sy : 1
  const x = value(s, 'centerX') + s.halfWidth * sx * pinch
  const y = sn >= 0 ? waist + (s.top - waist) * sy : waist - (waist - s.bottom) * sy
  return [x, y]
}

export interface LoftOptions {
  readonly radial?: number
  readonly perSpan?: number
}

export interface LoftResult {
  readonly body: BufferGeometry
  /** Flat end caps, kept apart so they can use a darker material (intakes, exhausts). */
  readonly caps: BufferGeometry
}

export function loft(sections: readonly Section[], { radial = 56, perSpan = 6 }: LoftOptions = {}): LoftResult {
  const rings = interpolateSections(sections, perSpan)
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const zMax = rings[0]!.z
  const zSpan = zMax - rings[rings.length - 1]!.z

  // The seam sits at the bottom (angle -π/2), where it is never seen.
  rings.forEach((ring) => {
    for (let i = 0; i <= radial; i++) {
      const angle = -Math.PI / 2 + (i / radial) * Math.PI * 2
      const [x, y] = sectionPoint(ring, angle)
      positions.push(x, y, ring.z)
      uvs.push(i / radial, (zMax - ring.z) / zSpan)
    }
  })
  const stride = radial + 1
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < radial; i++) {
      const a = r * stride + i
      const b = a + stride
      // Rings run nose to tail and points run counter-clockwise (seen from +Z):
      // this order keeps the faces pointing outwards.
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const body = new BufferGeometry()
  body.setAttribute('position', new Float32BufferAttribute(positions, 3))
  body.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  body.setIndex(indices)
  body.computeVertexNormals()

  return { body, caps: buildCaps(rings[0]!, rings[rings.length - 1]!, radial) }
}

function buildCaps(front: Section, back: Section, radial: number): BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const cap = (s: Section, facing: 1 | -1) => {
    const cx = value(s, 'centerX')
    const cy = value(s, 'waist')
    for (let i = 0; i < radial; i++) {
      const a0 = -Math.PI / 2 + (i / radial) * Math.PI * 2
      const a1 = -Math.PI / 2 + ((i + 1) / radial) * Math.PI * 2
      const [x0, y0] = sectionPoint(s, a0)
      const [x1, y1] = sectionPoint(s, a1)
      const tri = facing === 1 ? [cx, cy, x0, y0, x1, y1] : [cx, cy, x1, y1, x0, y0]
      for (let k = 0; k < 3; k++) {
        positions.push(tri[k * 2]!, tri[k * 2 + 1]!, s.z)
        normals.push(0, 0, facing)
        uvs.push(0, 0)
      }
    }
  }
  cap(front, 1)
  cap(back, -1)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  return geo
}
