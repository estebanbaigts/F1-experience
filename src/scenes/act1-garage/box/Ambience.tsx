import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Points,
  PointsMaterial,
  type PointLight,
  SRGBColorSpace,
} from 'three'
import { useQuality } from '../../../app/quality-store'
import { useReducedMotion } from '../../../lib/useMediaQuery'
import type { LightRig } from '../intro'
import { BLOWER, BOX, TROLLEYS, TYRE_STACKS, WORK_LAMP } from './layout'

const GREEN = new Color('#38ff7a').multiplyScalar(3)
const AMBER = new Color('#ffb020').multiplyScalar(3)
const RED = new Color('#ff2a1f').multiplyScalar(3)

interface Led {
  readonly position: readonly [number, number, number]
  /** Seconds per blink cycle; 0 = steady. */
  readonly blink: number
  readonly color: Color
  /** Switches to amber now and then (a blanket reaching temperature). */
  readonly warns?: boolean
}

const LEDS: readonly Led[] = [
  // Tyre blanket controllers, on the side facing the car.
  ...TYRE_STACKS.filter((s) => s.blanket).flatMap((s, i) => [
    { position: [s.x + 0.4, 1.12, s.z - 0.04] as const, blink: 0, color: GREEN, warns: true },
    { position: [s.x + 0.4, 1.12, s.z + 0.04] as const, blink: 0.9 + i * 0.27, color: RED },
  ]),
  // Blower power, trolley chargers.
  { position: [BLOWER.x + 0.28, 0.62, BLOWER.z + 0.1], blink: 0, color: GREEN },
  { position: [BLOWER.x + 0.28, 0.62, BLOWER.z - 0.02], blink: 2.4, color: AMBER },
  ...TROLLEYS.map((t, i) => ({ position: [t.x - 0.32, 1.02, t.z + 0.2] as const, blink: i === 1 ? 1.3 : 0, color: GREEN })),
]

const ledColor = new Color()

/** Built once, outside React (mutated every frame). */
let leds: InstancedMesh<BoxGeometry, MeshBasicMaterial> | null = null
function getLeds() {
  if (!leds) {
    const dummy = new Object3D()
    leds = new InstancedMesh(new BoxGeometry(0.03, 0.02, 0.012), new MeshBasicMaterial({ toneMapped: false }), LEDS.length)
    LEDS.forEach((led, i) => {
      dummy.position.set(...led.position)
      dummy.rotation.set(0, Math.PI / 2, 0)
      dummy.updateMatrix()
      leds?.setMatrixAt(i, dummy.matrix)
      leds?.setColorAt(i, led.color)
    })
  }
  return leds
}

/** Small status LEDs: steady, blinking, or warning now and then. */
function StatusLights({ rig }: { rig: LightRig }) {
  useFrame(({ clock }) => {
    const mesh = getLeds()
    const t = clock.elapsedTime
    const on = rig.env * rig.master
    LEDS.forEach((led, i) => {
      const lit = led.blink === 0 || (t / led.blink) % 1 < 0.5
      const warning = led.warns === true && Math.sin(t * 0.21 + i) > 0.82
      ledColor.copy(warning ? AMBER : led.color).multiplyScalar(lit ? on : 0.04 * on)
      mesh.setColorAt(i, ledColor)
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return <primitive object={getLeds()} dispose={null} />
}

/** Backlit garage number above the screens. Fictional. */
function GarageNumber({ rig, accent }: { rig: LightRig; accent: string }) {
  const material = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const draw = () => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, 512, 256)
      ctx.fillStyle = '#e8ecf2'
      ctx.font = "800 200px 'Archivo Variable', 'Arial Narrow', sans-serif"
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'right'
      ctx.fillText('04', 330, 136)
      ctx.fillStyle = accent
      ctx.fillRect(352, 70, 6, 132)
      ctx.fillStyle = '#e8ecf2'
      ctx.textAlign = 'left'
      ctx.font = "600 34px 'JetBrains Mono Variable', ui-monospace, monospace"
      ctx.fillText('BOX', 378, 106)
      ctx.fillStyle = '#8a9099'
      ctx.font = "500 22px 'JetBrains Mono Variable', ui-monospace, monospace"
      ctx.fillText('PIT LANE', 378, 150)
      texture.needsUpdate = true
    }
    draw()
    void document.fonts?.ready.then(draw)
    return new MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, color: 0x000000 })
  }, [accent])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )

  useFrame(() => {
    material.color.setScalar(1.3 * rig.env * rig.master)
  })

  return (
    <mesh position={[0, 3.45, BOX.back + 0.08]} material={material}>
      <planeGeometry args={[1.8, 0.9]} />
    </mesh>
  )
}

const DUST = 380
const DUST_BOX = { x: 2.4, yMin: 0.25, yMax: 3.8, zMin: -3.6, zMax: 4.2 } as const

function buildDust() {
  const base = new Float32Array(DUST * 3)
  const phase = new Float32Array(DUST)
  let seed = 12345
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < DUST; i++) {
    base[i * 3] = (rand() * 2 - 1) * DUST_BOX.x
    base[i * 3 + 1] = DUST_BOX.yMin + rand() * (DUST_BOX.yMax - DUST_BOX.yMin)
    base[i * 3 + 2] = DUST_BOX.zMin + rand() * (DUST_BOX.zMax - DUST_BOX.zMin)
    phase[i] = rand() * Math.PI * 2
  }
  const position = new BufferAttribute(base.slice(), 3)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', position)

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 32, 32)
  }
  const material = new PointsMaterial({
    size: 0.016,
    map: new CanvasTexture(canvas),
    color: '#d9e2f2',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  return { points, material, position, base, phase }
}

let dust: ReturnType<typeof buildDust> | null = null
function getDust() {
  dust ??= buildDust()
  return dust
}

/** Dust drifting slowly through the light above the car. */
function Dust({ rig }: { rig: LightRig }) {
  const reducedMotion = useReducedMotion()

  useFrame(({ clock }) => {
    const { material, position, base, phase } = getDust()
    const t = reducedMotion ? 0 : clock.elapsedTime
    const array = position.array as Float32Array
    const span = DUST_BOX.yMax - DUST_BOX.yMin
    for (let i = 0; i < DUST; i++) {
      const p = phase[i]!
      array[i * 3] = base[i * 3]! + Math.sin(t * 0.11 + p) * 0.25
      // Very slow fall, wrapping round to the top.
      const y = base[i * 3 + 1]! - t * 0.02 - DUST_BOX.yMin
      array[i * 3 + 1] = DUST_BOX.yMin + (((y % span) + span) % span) + Math.sin(t * 0.17 + p * 2) * 0.05
      array[i * 3 + 2] = base[i * 3 + 2]! + Math.cos(t * 0.09 + p) * 0.25
    }
    position.needsUpdate = true
    material.opacity = 0.55 * rig.env * rig.master
  })

  return <primitive object={getDust().points} dispose={null} />
}

/** Inspection lamp on the floor: a small pool of cold light around the wheel being worked on. */
function WorkLamp({ rig }: { rig: LightRig }) {
  const material = useMemo(() => new MeshBasicMaterial({ color: 0x000000, toneMapped: false }), [])
  const light = useRef<PointLight>(null)
  useEffect(() => () => material.dispose(), [material])

  useFrame(() => {
    const on = rig.env * rig.master
    material.color.setScalar(5 * on)
    if (light.current) light.current.intensity = 2.2 * on
  })

  return (
    <>
      <mesh position={WORK_LAMP.position} rotation={[0, 0.6, Math.PI / 2]} material={material}>
        <capsuleGeometry args={[0.022, 0.26, 4, 8]} />
      </mesh>
      <pointLight ref={light} position={WORK_LAMP.light} color="#e9f0ff" intensity={0} distance={2.6} decay={1.6} />
    </>
  )
}

/** What makes the garage feel inhabited, apart from the crew. */
export function Ambience({ rig, accent }: { rig: LightRig; accent: string }) {
  const quality = useQuality()
  return (
    <>
      <StatusLights rig={rig} />
      <GarageNumber rig={rig} accent={accent} />
      <WorkLamp rig={rig} />
      {quality.tier !== 'low' && <Dust rig={rig} />}
    </>
  )
}
