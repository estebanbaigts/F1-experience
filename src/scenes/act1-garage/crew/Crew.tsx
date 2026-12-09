import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import {
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { useReducedMotion } from '../../../lib/useMediaQuery'
import { CAST, type CrewMember } from './cast'
import { PARTS, type Fabric } from './parts'
import { applyPose, buildSkeleton, createPose } from './skeleton'

/** Time at which the crew freezes when the visitor prefers reduced motion. */
const FROZEN_AT = 3.2

/**
 * Shirt with team-coloured side panels, drawn in the torso's own space.
 * The per-instance `stripe` attribute (0–1) switches the panels off for other teams' crew.
 */
function shirtMaterial(accent: { value: Color }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.78 })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uAccent = accent
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float stripe;\nvarying vec3 vTorso;\nvarying float vStripe;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTorso = position;\nvStripe = stripe;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uAccent;\nvarying vec3 vTorso;\nvarying float vStripe;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float side = smoothstep(0.155, 0.17, abs(vTorso.x)) * smoothstep(0.02, 0.08, vTorso.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, uAccent * 0.8, side * vStripe);`,
      )
  }
  material.customProgramCacheKey = () => 'crew-shirt'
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

function fabricColor(member: CrewMember, fabric: Fabric): string {
  switch (fabric) {
    case 'top':
    case 'sleeve':
      return member.kit
    case 'trousers':
      return member.trousers
    case 'skin':
      return member.skin
    case 'gloves':
      return member.hands
    case 'shoes':
      return '#0a0a0b'
    case 'headgear':
      return '#0e0f11'
  }
}

/**
 * Built once, outside React: skeletons are posed every frame and the instanced meshes copy the
 * joints' world matrices. One draw call per body part for the whole crew.
 */
function buildCrew() {
  const accent = { value: new Color() }
  const materials: Record<Fabric, MeshStandardMaterial> = {
    top: shirtMaterial(accent),
    sleeve: new MeshStandardMaterial({ roughness: 0.78 }),
    trousers: new MeshStandardMaterial({ roughness: 0.85 }),
    skin: new MeshStandardMaterial({ roughness: 0.62 }),
    gloves: new MeshStandardMaterial({ roughness: 0.7 }),
    shoes: new MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }),
    headgear: new MeshStandardMaterial({ roughness: 0.6, metalness: 0.15 }),
  }
  const color = new Color()
  const meshes = PARTS.map((part) => {
    const geometry = part.build()
    if (part.fabric === 'top') {
      geometry.setAttribute('stripe', new InstancedBufferAttribute(new Float32Array(CAST.map((m) => m.stripe)), 1))
    }
    const mesh = new InstancedMesh(geometry, materials[part.fabric], CAST.length * part.joints.length)
    mesh.name = `crew-${part.name}`
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    // Instances move around the garage: the geometry's own bounds say nothing about where they are.
    mesh.frustumCulled = false
    CAST.forEach((member, i) => {
      color.set(fabricColor(member, part.fabric))
      part.joints.forEach((_, k) => mesh.setColorAt(i * part.joints.length + k, color))
    })
    return mesh
  })
  const shadowGeometry = new PlaneGeometry(1, 1)
  shadowGeometry.rotateX(-Math.PI / 2)
  const shadows = new InstancedMesh(
    shadowGeometry,
    new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, color: '#000000' }),
    CAST.length,
  )
  shadows.instanceMatrix.setUsage(DynamicDrawUsage)
  shadows.frustumCulled = false
  shadows.renderOrder = 1

  return {
    accent,
    meshes,
    shadows,
    skeletons: CAST.map(() => buildSkeleton()),
    poses: CAST.map(() => createPose()),
  }
}

let crew: ReturnType<typeof buildCrew> | null = null
function getCrew() {
  crew ??= buildCrew()
  return crew
}

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const scale = new Vector3()

/** The people in the garage: engineers at the desk, mechanics at work, someone crossing the pit lane. */
export function Crew({ accent }: { accent: string }) {
  const reducedMotion = useReducedMotion()
  const { meshes, shadows } = getCrew()

  useEffect(() => {
    getCrew().accent.value.set(accent)
  }, [accent])

  useFrame(({ clock }) => {
    const c = getCrew()
    const t = reducedMotion ? FROZEN_AT : clock.elapsedTime
    CAST.forEach((member, i) => {
      const pose = c.poses[i]!
      const skeleton = c.skeletons[i]!
      member.activity(pose, t)
      applyPose(skeleton, pose)
      PARTS.forEach((part, p) => {
        const mesh = c.meshes[p]!
        part.joints.forEach((joint, k) => mesh.setMatrixAt(i * part.joints.length + k, skeleton.joints[joint].matrixWorld))
      })
      // Soft contact shadow under each figure; wider when crouching or kneeling.
      const size = 0.85 - pose.lift * 0.9
      matrix.compose(position.set(pose.x, 0.004, pose.z), rotation, scale.set(size, 1, size))
      c.shadows.setMatrixAt(i, matrix)
    })
    c.meshes.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true
    })
    c.shadows.instanceMatrix.needsUpdate = true
  })

  return (
    <group dispose={null}>
      {meshes.map((mesh) => (
        <primitive key={mesh.name} object={mesh} />
      ))}
      <primitive object={shadows} />
    </group>
  )
}
