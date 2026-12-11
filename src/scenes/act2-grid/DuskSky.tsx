import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { DirectionalLight, SpotLight, Vector3, type HemisphereLight } from 'three'
import { useQuality } from '../../app/quality-store'
import { DUSK, fog, glowDirection, setSky, sky, skyMaterial } from '../sky/dome'
import { stage } from './stage'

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
    setSky(camera.position, f)
    // Dusk, not night: on a phone screen anything darker reads as black.
    scene.environmentIntensity = f * 1.7
    if (hemi.current) hemi.current.intensity = f * 1.4
    sun.intensity = f * 2.8
    for (const flood of floods) flood.intensity = f * 3.6
  })

  return (
    <>
      <primitive object={sky} />
      <primitive object={fog} attach="fog" />

      {/* Reflections: the same dusk, simplified into light shapes. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#070b16']} />
        <Lightformer form="rect" intensity={2.2} color={DUSK.glow} position={[-40, 4, 120]} scale={[260, 18, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#4a5a82" position={[0, 90, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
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
