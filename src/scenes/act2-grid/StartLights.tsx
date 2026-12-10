import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CircleGeometry, Color, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PointLight } from 'three'
import { startStore } from '../../director/startSequence'
import { mergeAll } from '../../lib/geometry'
import { GRID } from './config'
import { stage } from './stage'

/** Five columns of four lamps; the top two rows are the red start lights. */
const COLUMNS = 5
const ROWS = 4
const RED_ROWS = 2
const COLUMN_SPACING = 0.6
const ROW_SPACING = 0.24
const LAMP_RADIUS = 0.1

const { x: GX, y: GY, z: GZ } = GRID.gantry
/** Column 0 is on the drivers' left (+X when facing +Z): the lights come on left to right. */
const columnX = (c: number) => GX - (c - (COLUMNS - 1) / 2) * COLUMN_SPACING
const rowY = (r: number) => GY + ((ROWS - 1) / 2 - r) * ROW_SPACING

const LIT = new Color(1, 0.05, 0.02).multiplyScalar(11)
const DARK = new Color(0.035, 0.006, 0.005)

/** Black housings with a visor over every lamp, merged into one mesh. */
function housingGeometry() {
  const parts = []
  for (let c = 0; c < COLUMNS; c++) {
    const body = new BoxGeometry(0.46, ROWS * ROW_SPACING + 0.12, 0.2)
    body.translate(columnX(c), GY, GZ)
    parts.push(body)
    for (let r = 0; r < ROWS; r++) {
      const visor = new BoxGeometry(0.27, 0.018, 0.13)
      visor.translate(columnX(c), rowY(r) + LAMP_RADIUS + 0.02, GZ - 0.165)
      parts.push(visor)
    }
  }
  return mergeAll(parts)
}

/** Built once, on first use, and kept: the scene can be left and entered again. */
let built: { housing: Mesh; lamps: InstancedMesh; glow: PointLight } | null = null
function getLights() {
  if (built) return built
  const housing = new Mesh(housingGeometry(), new MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.55, metalness: 0.3 }))
  housing.castShadow = false

  // Lamps face the grid (−Z).
  const disc = new CircleGeometry(LAMP_RADIUS, 24)
  disc.rotateY(Math.PI)
  const lamps = new InstancedMesh(disc, new MeshBasicMaterial({ toneMapped: false }), COLUMNS * ROWS)
  const dummy = new Object3D()
  for (let c = 0; c < COLUMNS; c++) {
    for (let r = 0; r < ROWS; r++) {
      dummy.position.set(columnX(c), rowY(r), GZ - 0.102)
      dummy.updateMatrix()
      lamps.setMatrixAt(c * ROWS + r, dummy.matrix)
      lamps.setColorAt(c * ROWS + r, DARK)
    }
  }

  // Red spill on the track in front of the gantry while the lights are on.
  const glow = new PointLight('#ff2a12', 0, 40, 1.2)
  glow.position.set(GX, GY - 0.6, GZ - 2.5)
  built = { housing, lamps, glow }
  return built
}

const color = new Color()

/** The start gantry's lights, driven by the start sequence (one column per light). */
export function StartLights() {
  const { housing, lamps, glow } = getLights()

  useFrame(() => {
    // Fetched again here: the frame loop mutates the shared objects, not the render's copies.
    const { lamps, glow } = getLights()
    const { lit } = startStore.get()
    for (let c = 0; c < COLUMNS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const on = r < RED_ROWS && c < lit
        color.copy(on ? LIT : DARK).multiplyScalar(on ? 1 : stage.fade)
        lamps.setColorAt(c * ROWS + r, color)
      }
    }
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true
    glow.intensity = (lit / COLUMNS) * 6 * stage.fade
  })

  return (
    <>
      <primitive object={housing} />
      <primitive object={lamps} />
      <primitive object={glow} />
    </>
  )
}
