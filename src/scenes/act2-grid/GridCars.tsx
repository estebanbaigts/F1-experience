import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, type Group } from 'three'
import { TeamCar } from '../../cars/TeamCar'
import { useStore } from '../../lib/store'
import { raceDrawStore } from '../race/draw'
import { GRID } from './config'
import { launchDistance, placeCar } from './grid'
import { stage } from './stage'

/** Soft dark patch under each car: grounds it where the sun's shadow does not reach. */
let blob: { geometry: PlaneGeometry; material: MeshBasicMaterial } | null = null
function getBlob() {
  if (blob) return blob
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(0,0,0,0.9)')
  gradient.addColorStop(0.55, 'rgba(0,0,0,0.6)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const geometry = new PlaneGeometry(2.5, 6.2)
  geometry.rotateX(-Math.PI / 2)
  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  })
  blob = { geometry, material }
  return blob
}

const parked = GRID.slots.map((slot) => placeCar(slot))

/**
 * The front of the grid, in the order of the draw. After the lights go out, every car launches
 * after its own reaction time.
 */
export function GridCars() {
  const cars = useRef<(Group | null)[]>([])
  const { geometry, material } = getBlob()
  const draw = useStore(raceDrawStore, (s) => s.draw)

  useFrame(() => {
    const t = stage.launch
    GRID.slots.forEach((slot, i) => {
      const car = cars.current[i]
      if (!car) return
      const travel = t < 0 ? 0 : launchDistance(t, draw.grid[i]!.reaction)
      const { position } = placeCar(slot, travel)
      car.position.set(position[0], position[1], position[2])
      // Past La Source the car is out of every shot: no need to keep drawing it.
      car.visible = travel < GRID.launch.gone
    })
  })

  return (
    <>
      {parked.map((car, i) => (
        <group
          key={`${draw.seed}-${i}`}
          ref={(g) => {
            cars.current[i] = g
          }}
          position={car.position}
          rotation={[car.rotation[0], car.rotation[1], car.rotation[2], 'YXZ']}
        >
          <TeamCar teamId={draw.grid[i]!.team} />
          <mesh geometry={geometry} material={material} position-y={0.02} dispose={null} />
        </group>
      ))}
    </>
  )
}
