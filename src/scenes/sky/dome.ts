import { BackSide, Color, Fog, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'

/**
 * The evening sky over Spa, shared by every outdoor act: a gradient dome that follows the
 * camera, and the fog into the valley. Colours and levels are set each frame by the act on
 * stage (only one is mounted at a time).
 */
export const DUSK = {
  /** Deep blue overhead, the horizon glowing where the sun has just set (grid of Act II). */
  zenith: '#03060e',
  horizon: '#1a2440',
  glow: '#b86a3e',
  /** Where the sun went down, in the grid frame. */
  glowDirection: [-0.3, 0.06, 1] as const,
  fog: { color: '#141b2c', near: 70, far: 520 },
} as const

/** The same sky an hour later: the glow almost gone. */
export const NIGHTFALL = { zenith: '#010309', horizon: '#0c1222', glow: '#4f2618', fog: '#0a0f1a' } as const

const SKY_RADIUS = 1200

export const glowDirection = new Vector3(...DUSK.glowDirection).normalize()

export const skyMaterial = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: {
    uZenith: { value: new Color(DUSK.zenith) },
    uHorizon: { value: new Color(DUSK.horizon) },
    uGlow: { value: new Color(DUSK.glow) },
    uGlowDir: { value: glowDirection },
    uLevel: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uGlow;
    uniform vec3 uGlowDir;
    uniform float uLevel;
    varying vec3 vDir;
    void main() {
      vec3 dir = normalize(vDir);
      float h = dir.y;
      vec3 color = mix(uHorizon, uZenith, smoothstep(-0.02, 0.5, h));
      // Afterglow: a warm band hugging the horizon, strongest towards the sunset.
      float facing = max(dot(normalize(dir.xz), normalize(uGlowDir.xz)), 0.0);
      float band = exp(-max(h, 0.0) * 14.0) * (0.2 + 0.8 * pow(facing, 4.0));
      color += uGlow * band * 0.75;
      // Below the horizon: the valley in haze.
      color = mix(color, uHorizon * 0.55, smoothstep(0.0, -0.12, h));
      gl_FragColor = vec4(color * uLevel, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

export const sky = new Mesh(new SphereGeometry(SKY_RADIUS, 48, 24), skyMaterial)
sky.frustumCulled = false
sky.renderOrder = -1

export const fog = new Fog(DUSK.fog.color, DUSK.fog.near, DUSK.fog.far)

const palette = {
  zenith: [new Color(DUSK.zenith), new Color(NIGHTFALL.zenith)],
  horizon: [new Color(DUSK.horizon), new Color(NIGHTFALL.horizon)],
  glow: [new Color(DUSK.glow), new Color(NIGHTFALL.glow)],
  fog: [new Color(DUSK.fog.color), new Color(NIGHTFALL.fog)],
} as const

/**
 * Sets the sky for this frame: `level` fades it in from black (0–1), `dusk` moves it from the
 * grid's light (0) to nightfall (1). The dome is centred on the camera.
 */
export function setSky(camera: Vector3, level: number, dusk = 0): void {
  sky.position.copy(camera)
  const u = skyMaterial.uniforms
  ;(u.uZenith!.value as Color).lerpColors(palette.zenith[0], palette.zenith[1], dusk)
  ;(u.uHorizon!.value as Color).lerpColors(palette.horizon[0], palette.horizon[1], dusk)
  ;(u.uGlow!.value as Color).lerpColors(palette.glow[0], palette.glow[1], dusk)
  u.uLevel!.value = level
  fog.color.lerpColors(palette.fog[0], palette.fog[1], dusk).multiplyScalar(level)
}
