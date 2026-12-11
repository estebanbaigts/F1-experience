import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3 } from 'three'
import { heatOf, tailOf, type SparkPool } from './sparks'

/**
 * The sparks on screen: one quad per spark, from the tail of its streak to its head, a few
 * pixels wide whatever the distance (a line in WebGL is one pixel). Additive and brighter than
 * white, so that the bloom makes them glow.
 */

const vertexShader = /* glsl */ `
attribute vec3 tail;
attribute vec2 corner;
attribute float heat;
uniform vec2 resolution;
uniform float width;
varying float vHeat;
varying vec2 vCorner;
void main() {
  vHeat = heat;
  vCorner = corner;
  vec4 head = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec4 back = projectionMatrix * modelViewMatrix * vec4(tail, 1.0);
  if (heat <= 0.0 || head.w <= 0.0 || back.w <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 a = back.xy / back.w * resolution * 0.5;
  vec2 b = head.xy / head.w * resolution * 0.5;
  vec2 d = b - a;
  float len = length(d);
  vec2 along = len > 0.001 ? d / len : vec2(1.0, 0.0);
  vec2 across = vec2(-along.y, along.x);
  vec4 p = corner.x > 0.5 ? head : back;
  // Half a width past either end: a streak seen end on is still a dot.
  vec2 px = (across * corner.y + along * (corner.x * 2.0 - 1.0)) * width * 0.5;
  p.xy += px * 2.0 / resolution * p.w;
  gl_Position = p;
}
`

const fragmentShader = /* glsl */ `
varying float vHeat;
varying vec2 vCorner;
void main() {
  float across = 1.0 - vCorner.y * vCorner.y;
  float along = mix(0.2, 1.0, vCorner.x);
  vec3 hot = vec3(1.0, 0.84, 0.55) * 9.0;
  vec3 cool = vec3(1.0, 0.33, 0.05) * 2.2;
  vec3 colour = mix(cool, hot, vHeat * vHeat);
  gl_FragColor = vec4(colour * across * along * smoothstep(0.0, 0.3, vHeat), 1.0);
}
`

export interface SparkMesh {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>
  readonly capacity: number
}

export function createSparkMesh(capacity: number): SparkMesh {
  const geometry = new BufferGeometry()
  const vertices = capacity * 4
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices * 3), 3))
  geometry.setAttribute('tail', new BufferAttribute(new Float32Array(vertices * 3), 3))
  geometry.setAttribute('heat', new BufferAttribute(new Float32Array(vertices), 1))
  const corner = new Float32Array(vertices * 2)
  const index = new Uint16Array(capacity * 6)
  for (let k = 0; k < capacity; k++) {
    corner.set([0, -1, 0, 1, 1, -1, 1, 1], k * 8)
    const v = k * 4
    // Counter-clockwise on screen, whichever way the streak points: front faces.
    index.set([v, v + 2, v + 1, v + 1, v + 2, v + 3], k * 6)
  }
  geometry.setAttribute('corner', new BufferAttribute(corner, 2))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.setDrawRange(0, 0)
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { resolution: { value: new Vector2(1, 1) }, width: { value: 2.5 } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'sparks'
  // The sparks follow the cars anywhere on the lap.
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return { mesh, capacity }
}

const tail = new Vector3()

/** Writes the live sparks into the mesh. `resolution` is the drawing buffer size, pixels. */
export function drawSparks(target: SparkMesh, pool: SparkPool, width: number, height: number, pixelRatio: number): void {
  const { geometry, material } = target.mesh
  const position = geometry.getAttribute('position') as BufferAttribute
  const tails = geometry.getAttribute('tail') as BufferAttribute
  const heat = geometry.getAttribute('heat') as BufferAttribute
  const count = Math.min(pool.count, target.capacity)
  for (let i = 0; i < count; i++) {
    const s = pool.sparks[i]!
    tailOf(s, tail)
    const h = heatOf(s)
    for (let c = 0; c < 4; c++) {
      const v = i * 4 + c
      position.setXYZ(v, s.position.x, s.position.y, s.position.z)
      tails.setXYZ(v, tail.x, tail.y, tail.z)
      heat.setX(v, h)
    }
  }
  position.needsUpdate = true
  tails.needsUpdate = true
  heat.needsUpdate = true
  geometry.setDrawRange(0, count * 6)
  material.uniforms.resolution!.value.set(width, height)
  material.uniforms.width!.value = 2.2 * pixelRatio
}
