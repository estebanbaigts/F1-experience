import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import type { LightRig } from '../intro'
import { buildPitBox } from './buildPitBox'
import { SCREENS, type ScreenKind } from './layout'
import { createTelemetryScreen } from './telemetryTexture'

const KINDS: readonly ScreenKind[] = ['traces', 'timing', 'tyres']

/** Built once and shared: the garage geometry never changes. */
let geometry: ReturnType<typeof buildPitBox> | null = null
function pitBoxGeometry() {
  geometry ??= buildPitBox()
  return geometry
}

const LED_GAIN = 4
const SCREEN_GAIN = 1.6

/**
 * The team's garage: walls, equipment, screens and the pit lane outside the door.
 * Emissive parts follow the light rig: they come on with the strips and go dark at the end of the act.
 */
export function PitBox({ accent, rig }: { accent: string; rig: LightRig }) {
  const geo = pitBoxGeometry()
  const accentColor = useMemo(() => new Color(accent), [accent])

  const materials = useMemo(() => {
    return {
      panels: new MeshStandardMaterial({ color: '#1a1c21', roughness: 0.42, metalness: 0.35 }),
      structure: new MeshStandardMaterial({ color: '#0d0e11', roughness: 0.7, metalness: 0.2 }),
      led: new MeshBasicMaterial({ color: 0x000000, toneMapped: false }),
      paint: new MeshStandardMaterial({ color: '#a8932c', roughness: 0.8 }),
      metal: new MeshStandardMaterial({ color: '#2b2e34', roughness: 0.32, metalness: 0.85 }),
      rubber: new MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.9 }),
      blankets: new MeshStandardMaterial({ color: '#16181c', roughness: 0.95 }),
      bezels: new MeshStandardMaterial({ color: '#050506', roughness: 0.4, metalness: 0.5 }),
      concrete: new MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.92 }),
      // Far away and outside: not fogged, so the circuit lights read through the opening at night.
      lamps: new MeshBasicMaterial({ color: new Color('#fff3e0').multiplyScalar(6), toneMapped: false, fog: false }),
      signal: new MeshStandardMaterial({ color: '#b3170f', roughness: 0.4, metalness: 0.1 }),
      task: new MeshBasicMaterial({ color: 0x000000, toneMapped: false }),
    }
  }, [])

  // One live screen per kind, shown on every display of that kind.
  const screens = useMemo(
    () =>
      KINDS.map((kind, i) => {
        const screen = createTelemetryScreen(kind, accent, 17 + i * 31)
        // Screens emit their own light: unaffected by the garage lighting, slightly hot for bloom.
        return { kind, screen, material: new MeshBasicMaterial({ map: screen.texture, color: 0x000000, toneMapped: false }) }
      }),
    [accent],
  )

  useEffect(
    () => () => {
      Object.values(materials).forEach((m) => m.dispose())
      screens.forEach(({ material }) => {
        material.map?.dispose()
        material.dispose()
      })
    },
    [materials, screens],
  )

  useFrame(({ clock }) => {
    const on = rig.env * rig.master
    materials.led.color.copy(accentColor).multiplyScalar(LED_GAIN * on)
    materials.task.color.setRGB(3.2 * on, 3.3 * on, 3.5 * on)
    // Screens flicker on slightly after the LEDs, as if waking from standby.
    const screen = SCREEN_GAIN * Math.min(1, Math.max(0, rig.env * 1.4 - 0.4)) * rig.master
    screens.forEach(({ material, screen: live }) => {
      material.color.setScalar(screen)
      if (screen > 0) live.update(clock.elapsedTime)
    })
  })

  return (
    <group dispose={null}>
      <mesh geometry={geo.panels} material={materials.panels} receiveShadow />
      <mesh geometry={geo.structure} material={materials.structure} receiveShadow />
      <mesh geometry={geo.led} material={materials.led} />
      <mesh geometry={geo.paint} material={materials.paint} />
      <mesh geometry={geo.metal} material={materials.metal} castShadow />
      <mesh geometry={geo.rubber} material={materials.rubber} castShadow />
      <mesh geometry={geo.blankets} material={materials.blankets} castShadow />
      <mesh geometry={geo.bezels} material={materials.bezels} />
      <mesh geometry={geo.concrete} material={materials.concrete} receiveShadow />
      <mesh geometry={geo.lamps} material={materials.lamps} />
      <mesh geometry={geo.signal} material={materials.signal} />
      <mesh geometry={geo.task} material={materials.task} />
      {SCREENS.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} rotation-y={s.facing} material={screens.find((x) => x.kind === s.kind)?.material}>
          <planeGeometry args={[s.width, s.height]} />
        </mesh>
      ))}
    </group>
  )
}
