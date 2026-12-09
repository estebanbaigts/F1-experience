import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshBasicMaterial, type HemisphereLight, type PointLight, type RectAreaLight, type SpotLight } from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { useQuality } from '../../app/quality-store'
import { BOX, CABINETS } from './box/layout'
import { GARAGE } from './config'
import type { LightRig } from './intro'

RectAreaLightUniformsLib.init()

const STRIP_COLOR = [1, 1.04, 1.1] as const // cold white, slightly blue
/** Environment reflections at full reveal: dark liveries need more than the default. */
const ENV_MAX = 1.8

const FLOOR_DEPTH = BOX.front - BOX.back
const FLOOR_Z = (BOX.front + BOX.back) / 2

/** Lighting of the pit box: strips above the car, ceiling panels, reflective epoxy floor. */
export function GarageSet({ rig }: { rig: LightRig }) {
  const quality = useQuality()
  const areaLights = useRef<(RectAreaLight | null)[]>([])
  const spot = useRef<SpotLight>(null)
  const fill = useRef<HemisphereLight>(null)
  const taskLights = useRef<(PointLight | null)[]>([])

  const panelMaterial = useMemo(() => new MeshBasicMaterial({ color: 0x000000, toneMapped: false }), [])
  useEffect(() => () => panelMaterial.dispose(), [panelMaterial])

  const stripMaterials = useMemo(
    () => GARAGE.strips.map(() => new MeshBasicMaterial({ color: 0x000000, toneMapped: false })),
    [],
  )
  useEffect(() => () => stripMaterials.forEach((m) => m.dispose()), [stripMaterials])

  useFrame(({ scene }) => {
    scene.environmentIntensity = rig.env * ENV_MAX * rig.master
    GARAGE.strips.forEach((_, i) => {
      const level = (rig.strips[i] ?? 0) * rig.master
      stripMaterials[i]!.color.setRGB(STRIP_COLOR[0] * level * 6, STRIP_COLOR[1] * level * 6, STRIP_COLOR[2] * level * 6)
      const light = areaLights.current[i]
      if (light) light.intensity = level * (i === 0 ? 18 : 10)
    })
    const mean = (rig.strips.reduce((a, b) => a + b, 0) / rig.strips.length) * rig.master
    if (spot.current) spot.current.intensity = mean * (quality.areaLights ? 10 : 14)
    // The rest of the garage: dimmer panels and a soft fill so walls and equipment stay readable.
    panelMaterial.color.setRGB(STRIP_COLOR[0] * mean * 3, STRIP_COLOR[1] * mean * 3, STRIP_COLOR[2] * mean * 3)
    if (fill.current) fill.current.intensity = mean * 0.3
    for (const light of taskLights.current) if (light) light.intensity = rig.env * rig.master * 5
  })

  return (
    <>
      <fog attach="fog" args={[GARAGE.fog.color, GARAGE.fog.near, GARAGE.fog.far]} />

      {/* Reflections on the paint come from an environment of the same strips. */}
      <Environment resolution={256} frames={1}>
        {GARAGE.strips.map((s, i) => (
          <Lightformer
            key={i}
            form="rect"
            intensity={i === 0 ? 5 : 3}
            color="#eef3ff"
            position={[s.x, GARAGE.stripHeight, s.z]}
            rotation-x={Math.PI / 2}
            scale={[s.width * 2, s.length, 1]}
          />
        ))}
        {/* Backlit panel: outlines the silhouette through reflections only, without lighting the floor. */}
        <Lightformer form="rect" intensity={1.4} color="#a9c0e8" position={[0, 1.2, -8]} scale={[12, 1.2, 1]} />
        {/* Low kicker on the camera side: draws a light line along the sidepods. */}
        <Lightformer form="rect" intensity={3.2} color="#eef3ff" position={[7, 0.5, 5]} rotation-y={Math.PI / 3.2} scale={[9, 0.35, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#9aa4b4" position={[-8, 0.8, 0]} rotation-y={Math.PI / 2} scale={[10, 0.6, 1]} />
        {GARAGE.ceilingPanels.map((p, i) => (
          <Lightformer
            key={`panel-${i}`}
            form="rect"
            intensity={1.2}
            color="#eef3ff"
            position={[p.x, BOX.height, p.z]}
            rotation-x={Math.PI / 2}
            scale={[0.6, 2.6, 1]}
          />
        ))}
      </Environment>

      {GARAGE.ceilingPanels.map((p, i) => (
        <mesh key={i} position={[p.x, BOX.height - 0.02, p.z]} rotation-x={Math.PI / 2} material={panelMaterial}>
          <planeGeometry args={[0.3, 2.6]} />
        </mesh>
      ))}
      <hemisphereLight ref={fill} args={['#cfd8ea', '#0a0b0d', 0]} />
      {/* Task strips above the side cabinets: they light the worktops and the wall panels. */}
      {CABINETS.map((cab, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            taskLights.current[i] = l
          }}
          position={[cab.side * (BOX.halfWidth - 0.7), 1.75, (cab.from + cab.to) / 2]}
          color="#e6edf8"
          intensity={0}
          distance={7.5}
          decay={1.4}
        />
      ))}

      {GARAGE.strips.map((s, i) => (
        <group key={i} position={[s.x, GARAGE.stripHeight, s.z]}>
          <mesh rotation-x={Math.PI / 2} material={stripMaterials[i]}>
            <planeGeometry args={[s.width, s.length]} />
          </mesh>
          {quality.areaLights && (
            <rectAreaLight
              ref={(l) => {
                areaLights.current[i] = l
              }}
              width={s.width}
              height={s.length}
              color="#eef3ff"
              intensity={0}
              rotation-x={-Math.PI / 2}
            />
          )}
        </group>
      ))}

      {/* Soft top-down fill: grounds the car; kept low so it never reads as a point highlight on the clearcoat. */}
      <spotLight
        ref={spot}
        position={[0, 6, 0.4]}
        angle={0.42}
        penumbra={1}
        intensity={0}
        color="#e9efff"
        distance={14}
        decay={1.6}
      />

      {/* A few frames: the first one can run before the loaded model has its final transforms. */}
      <ContactShadows position={[0, 0.002, 0]} scale={[3.2, 7]} blur={1.4} far={0.7} opacity={1} frames={4} resolution={512} color="#000000" />

      {/* Epoxy floor of the garage; the pit lane outside is part of the box geometry. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, FLOOR_Z]} receiveShadow>
        <planeGeometry args={[BOX.halfWidth * 2, FLOOR_DEPTH]} />
        {quality.reflections ? (
          <MeshReflectorMaterial
            blur={[400, 120]}
            resolution={quality.tier === 'high' ? 1024 : 512}
            mixBlur={1}
            mixStrength={2.2}
            roughness={0.85}
            depthScale={1.1}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.4}
            color="#08090b"
            metalness={0.55}
            mirror={0}
          />
        ) : (
          <meshStandardMaterial color="#060708" roughness={0.6} metalness={0.2} />
        )}
      </mesh>
    </>
  )
}
