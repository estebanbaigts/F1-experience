import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SkinnedMesh,
  Vector3,
  type Object3D,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useReducedMotion } from '../../../lib/useMediaQuery'
import { CAST, SCANS, type CrewMember, type ScanName } from './cast'
import { createScanRig, poseScan, type ScanRig } from './scan'
import { createPose, type Pose } from './skeleton'
import { asset } from '../../../lib/asset'

/** Time at which the crew freezes when the visitor prefers reduced motion. */
const FROZEN_AT = 3.2
/** The scans are modelled in centimetres. */
const CENTIMETRE = 0.01

const scanUrl = (name: ScanName) => asset(`assets/crew/${name}.glb`)

/**
 * The scan's own material with its clothes dyed in the crew member's kit. The colour texture's
 * alpha marks the garments (1/3 top, 2/3 trousers, 1 as scanned) and its colour holds their folds,
 * a grey shade centred on 0.5 (see scripts/optimize-crew.mjs). Where filtering blends two codes,
 * the weights still add up to one, so the bare grey never shows along a hem.
 */
function kitMaterial(source: MeshStandardMaterial, member: CrewMember): MeshStandardMaterial {
  const material = source.clone()
  const top = { value: new Color(member.kit) }
  const bottom = { value: new Color(member.trousers) }
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTop = top
    shader.uniforms.uBottom = bottom
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTop;\nuniform vec3 uBottom;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float garment = sampledDiffuseColor.a;
        float isTop = 1.0 - smoothstep(0.42, 0.58, garment);
        float isBottom = smoothstep(0.42, 0.58, garment) * (1.0 - smoothstep(0.75, 0.92, garment));
        vec3 folds = diffuseColor.rgb * 2.0;
        diffuseColor.rgb = diffuseColor.rgb * (1.0 - isTop - isBottom) + folds * (uTop * isTop + uBottom * isBottom);
        diffuseColor.a = 1.0;`,
      )
  }
  material.customProgramCacheKey = () => 'crew-kit'
  return material
}

function shadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(0,0,0,0.75)')
    g.addColorStop(0.55, 'rgba(0,0,0,0.35)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new CanvasTexture(canvas)
}

interface Actor {
  /** Placed and turned where the crew member stands; scaled from centimetres. */
  readonly root: Group
  readonly rig: ScanRig
  readonly pose: Pose
  readonly material: MeshStandardMaterial
}

/** A crew member played by their scan: own copy of the body and skeleton, clothes in their kit. */
function cast(scan: Object3D, member: CrewMember): Actor {
  const body = clone(scan)
  let mesh: SkinnedMesh | null = null
  body.traverse((o) => {
    if (o instanceof SkinnedMesh) mesh = o
  })
  const skinned = mesh as SkinnedMesh | null
  if (!skinned || !(skinned.material instanceof MeshStandardMaterial)) throw new Error(`${member.scan}: no skinned mesh`)
  // The joints' nodes hold the bind pose (written by scripts/optimize-crew.mjs). Not skeleton.pose():
  // the mesh is quantized, and its inverse bind matrices are in the quantized units.
  const material = kitMaterial(skinned.material, member)
  skinned.material = material
  // Bounds are those of the bind pose: kneeling or walking, the body leaves them.
  skinned.frustumCulled = false
  const root = new Group()
  root.name = `crew-${member.role}`
  root.scale.setScalar(CENTIMETRE)
  root.add(body)
  return { root, rig: createScanRig(body, skinned.skeleton.bones), pose: createPose(), material }
}

/** Soft contact shadows under the crew, one instance each. Built once, outside React. */
let shadowMesh: InstancedMesh | null = null
function getShadows(): InstancedMesh {
  if (shadowMesh) return shadowMesh
  const geometry = new PlaneGeometry(1, 1)
  geometry.rotateX(-Math.PI / 2)
  shadowMesh = new InstancedMesh(
    geometry,
    new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, color: '#000000' }),
    CAST.length,
  )
  shadowMesh.instanceMatrix.setUsage(DynamicDrawUsage)
  shadowMesh.frustumCulled = false
  shadowMesh.renderOrder = 1
  return shadowMesh
}

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const scale = new Vector3()

/** The people in the garage: engineers at the desk, mechanics at work, someone crossing the pit lane. */
export function Crew() {
  const reducedMotion = useReducedMotion()
  const scans = useGLTF(SCANS.map(scanUrl))

  const actors = useMemo(
    () => CAST.map((member) => cast(scans[SCANS.indexOf(member.scan)]!.scene, member)),
    [scans],
  )
  const shadows = getShadows()

  useEffect(
    () => () => {
      for (const actor of actors) actor.material.dispose()
    },
    [actors],
  )

  useFrame(({ clock }) => {
    const t = reducedMotion ? FROZEN_AT : clock.elapsedTime
    CAST.forEach((member, i) => {
      const { root, rig, pose } = actors[i]!
      member.activity(pose, t)
      poseScan(rig, pose)
      root.position.set(pose.x, 0, pose.z)
      root.rotation.set(0, pose.yaw, 0)
      // Soft contact shadow under each figure; wider when crouching or kneeling.
      const size = 0.85 - pose.lift * 0.9
      matrix.compose(position.set(pose.x, 0.004, pose.z), rotation, scale.set(size, 1, size))
      getShadows().setMatrixAt(i, matrix)
    })
    getShadows().instanceMatrix.needsUpdate = true
  })

  return (
    <group dispose={null}>
      {actors.map((actor) => (
        <primitive key={actor.root.name} object={actor.root} />
      ))}
      <primitive object={shadows} />
    </group>
  )
}

for (const name of SCANS) useGLTF.preload(scanUrl(name))
