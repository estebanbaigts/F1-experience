import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import {
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  Vector3,
  type HemisphereLight,
} from 'three'
import { useQuality } from '../../app/quality-store'
import { GRID } from './config'
import { stage } from './stage'

const SKY_RADIUS = 1200
const glowDirection = new Vector3(...GRID.sky.glowDirection).normalize()

/** Gradient dome: deep blue overhead, the horizon glowing where the sun has just set. */
const skyMaterial = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: {
    uZenith: { value: new Color(GRID.sky.zenith) },
    uHorizon: { value: new Color(GRID.sky.horizon) },
    uGlow: { value: new Color(GRID.sky.glow) },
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

const sky = new Mesh(new SphereGeometry(SKY_RADIUS, 48, 24), skyMaterial)
sky.frustumCulled = false
sky.renderOrder = -1

const fogColor = new Color(GRID.fog.color)
const fog = new Fog(GRID.fog.color, GRID.fog.near, GRID.fog.far)

/** Centre of the grid, where the shadow camera of the low sun is aimed. */
const GRID_CENTRE = new Vector3(-2, -0.9, -52)
const SUN_DISTANCE = 120

/** The last direct sunlight, a little higher than the glow so its shadows stay readable (≈ 9°). */
const sun = new DirectionalLight('#ffb98f', 0)
sun.position.copy(GRID_CENTRE).addScaledVector(new Vector3(glowDirection.x, 0.16, glowDirection.z).normalize(), SUN_DISTANCE)
sun.target.position.copy(GRID_CENTRE)
sun.target.updateMatrixWorld()
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.04
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 9, bottom: -9, near: 40, far: 220 })
sun.shadow.camera.updateProjectionMatrix()

/** Cold floodlights on masts along both edges of the track, aimed at the grid, not at the stands. */
const floods = [
  { position: [13, 18, -36], target: [-3, -0.6, -46] },
  { position: [-17, 14, -62], target: [-2, -1, -52] },
].map(({ position, target }) => {
  const flood = new SpotLight('#e2eaff', 0, 0, 0.6, 0.9, 0)
  flood.position.set(position[0]!, position[1]!, position[2]!)
  flood.target.position.set(target[0]!, target[1]!, target[2]!)
  flood.target.updateMatrixWorld()
  return flood
})

/**
 * Dusk at Spa: sky dome, fog into the valley, the last warm light grazing the grid from beyond
 * the gantry, cold floodlights from the grandstand roofs, and matching reflections.
 */
export function DuskSky() {
  const quality = useQuality()
  const hemi = useRef<HemisphereLight>(null)

  useEffect(
    () => () => {
      skyMaterial.uniforms.uLevel!.value = 0
    },
    [],
  )

  useFrame(({ scene, camera }) => {
    const f = stage.fade
    sky.position.copy(camera.position)
    skyMaterial.uniforms.uLevel!.value = f
    fog.color.copy(fogColor).multiplyScalar(f)
    scene.environmentIntensity = f * 1.1
    if (hemi.current) hemi.current.intensity = f * 0.85
    sun.intensity = f * 2.0
    for (const flood of floods) flood.intensity = f * 2.6
  })

  return (
    <>
      <primitive object={sky} />
      <primitive object={fog} attach="fog" />

      {/* Reflections: the same dusk, simplified into light shapes. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#070b16']} />
        <Lightformer form="rect" intensity={2.2} color={GRID.sky.glow} position={[-40, 4, 120]} scale={[260, 18, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#3c4a6e" position={[0, 90, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#dce6ff" position={[24, 18, -40]} rotation-y={-Math.PI / 2} scale={[40, 4, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#dce6ff" position={[-24, 14, -60]} rotation-y={Math.PI / 2} scale={[40, 3, 1]} />
      </Environment>

      <hemisphereLight ref={hemi} args={['#6d80ad', '#17130f', 0]} />

      <primitive object={sun} castShadow={quality.tier !== 'low'} />
      {floods.map((flood, i) => (
        <primitive key={i} object={flood} />
      ))}
    </>
  )
}
