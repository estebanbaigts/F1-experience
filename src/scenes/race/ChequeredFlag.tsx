import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, DoubleSide, MeshStandardMaterial, NearestFilter, PlaneGeometry, type Group } from 'three'
import { raceFrame } from './raceState'
import { newPose, poseAt, roomAt } from './track'

/** Cloth and pole sizes, metres, and the height of the platform on the pit wall it is waved from. */
const FLAG = { width: 1.5, height: 1, pole: 2.2, platform: 3 }

/** The cloth, created on first use (its texture needs a canvas) and animated in place. */
const cloth: { geometry?: PlaneGeometry; material?: MeshStandardMaterial; rest?: Float32Array } = {}
function getCloth() {
  if (cloth.geometry && cloth.material && cloth.rest) return { geometry: cloth.geometry, material: cloth.material, rest: cloth.rest }
  const canvas = document.createElement('canvas')
  canvas.width = 12
  canvas.height = 8
  const ctx = canvas.getContext('2d')!
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 12; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#111' : '#f2f2f2'
      ctx.fillRect(x, y, 1, 1)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.magFilter = NearestFilter
  const geometry = new PlaneGeometry(FLAG.width, FLAG.height, 24, 12)
  geometry.translate(FLAG.width / 2, FLAG.pole - FLAG.height / 2, 0)
  cloth.geometry = geometry
  cloth.material = new MeshStandardMaterial({ map: texture, side: DoubleSide, roughness: 0.8 })
  cloth.rest = Float32Array.from(geometry.attributes.position!.array)
  return { geometry, material: cloth.material, rest: cloth.rest }
}

/** Ripples the cloth and sweeps the pole: keyed on race time, so a freeze frame freezes them too. */
function wave(pole: Group, yaw: number): void {
  const { geometry, rest } = getCloth()
  const t = raceFrame.time
  // Waved from 150 m before the leader reaches the line until well after.
  const waving = raceFrame.pastLine !== null && raceFrame.pastLine > -150
  pole.rotation.set(0, yaw, waving ? Math.sin(t * 7) * 0.6 : 0)
  const position = geometry.attributes.position!
  const array = position.array as Float32Array
  for (let i = 0; i < position.count; i++) {
    const x = rest[i * 3]!
    array[i * 3 + 2] = waving ? Math.sin(x * 5 - t * 16) * 0.12 * (x / FLAG.width) : -x * 0.15
    array[i * 3 + 1] = rest[i * 3 + 1]! - (waving ? 0 : x * 0.5)
  }
  position.needsUpdate = true
}

/** The chequered flag, waved from a platform on the pit wall at the line as the leader comes in. */
export function ChequeredFlag({ line }: { line: number }) {
  const pole = useRef<Group>(null)
  const { geometry, material } = getCloth()
  const placement = useMemo(() => {
    const pose = newPose()
    // A few metres past the line, clear of the gantry's legs; the cloth hangs out over the track.
    poseAt(line + 8, -(roomAt(line + 8).right + 0.6), pose)
    return { position: [pose.x, pose.y + FLAG.platform, pose.z] as const, yaw: pose.yaw }
  }, [line])

  useFrame(() => {
    if (pole.current) wave(pole.current, placement.yaw)
  })

  return (
    <group position={placement.position} ref={pole}>
      <mesh geometry={geometry} material={material} castShadow />
      <mesh position-y={FLAG.pole / 2}>
        <cylinderGeometry args={[0.015, 0.015, FLAG.pole, 6]} />
        <meshStandardMaterial color="#2a2a2a" />
      </mesh>
    </group>
  )
}
