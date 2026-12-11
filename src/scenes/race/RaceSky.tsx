import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { DirectionalLight, Vector3, type HemisphereLight } from 'three'
import { useQuality } from '../../app/quality-store'
import { DUSK, fog, glowDirection, setSky, sky, skyMaterial } from '../sky/dome'
import { raceFrame } from './raceState'

const SUN_DISTANCE = 120
/** The sun's direction from the scene: the glow, raised to about 9° so that shadows stay short. */
const towardsSun = new Vector3(glowDirection.x, 0.22, glowDirection.z).normalize()

/** Light levels at the start of the race (dusk 0). */
const LIGHT = { sky: 3.4, environment: 2.5, sun: 5.2 }

/** The last direct sunlight; its shadow box travels with the hero car. */
const sun = new DirectionalLight('#ffb98f', 0)
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.04
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 40, far: 220 })
sun.shadow.camera.updateProjectionMatrix()

/**
 * The race at dusk: the same sky as the grid (sky/dome.ts), darkening act after act (`dusk`,
 * 0 to 1), a low sun whose shadows follow the hero car, and matching reflections.
 */
export function RaceSky({ dusk }: { dusk: number }) {
  const quality = useQuality()
  const hemi = useRef<HemisphereLight>(null)

  useEffect(
    () => () => {
      skyMaterial.uniforms.uLevel!.value = 0
    },
    [],
  )

  useFrame(({ scene, camera }) => {
    setSky(camera.position, 1, dusk)
    // No floodlights out on the lap: the sky does the work, dimming as the evening goes on.
    const light = 1 - 0.25 * dusk
    scene.environmentIntensity = LIGHT.environment * light
    if (hemi.current) hemi.current.intensity = LIGHT.sky * light
    sun.intensity = LIGHT.sun * light * light
    sun.target.position.copy(raceFrame.hero)
    sun.position.copy(raceFrame.hero).addScaledVector(towardsSun, SUN_DISTANCE)
    sun.target.updateMatrixWorld()
  })

  return (
    <>
      <primitive object={sky} />
      <primitive object={fog} attach="fog" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#070b16']} />
        <Lightformer form="rect" intensity={2.2 * (1 - 0.6 * dusk)} color={DUSK.glow} position={[-40, 4, 120]} scale={[260, 18, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#4a5a82" position={[0, 90, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
      </Environment>
      <hemisphereLight ref={hemi} args={['#8796c2', '#2b241d', 0]} />
      <primitive object={sun} castShadow={quality.tier !== 'low'} />
      <primitive object={sun.target} />
    </>
  )
}
