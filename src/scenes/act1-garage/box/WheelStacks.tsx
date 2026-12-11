import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { Box3, InstancedMesh, Matrix4, Mesh } from 'three'
import { wheelPlacements } from './wheelPlacements'
import { asset } from '../../../lib/asset'

/** One spare wheel (rim, tyre, hub), from scripts/extract-wheel.mjs: axis vertical, on y = 0. */
const WHEEL_URL = asset('assets/box/wheel.glb')

/** Stacks of spare wheels in the corner of the garage: one instanced mesh per part of the wheel. */
export function WheelStacks() {
  const { scene } = useGLTF(WHEEL_URL)

  const parts = useMemo(() => {
    scene.updateMatrixWorld(true)
    const placements = wheelPlacements(new Box3().setFromObject(scene).max.y)
    const meshes: InstancedMesh[] = []
    const matrix = new Matrix4()
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const part = new InstancedMesh(object.geometry, object.material, placements.length)
      placements.forEach((placement, i) => part.setMatrixAt(i, matrix.multiplyMatrices(placement, object.matrixWorld)))
      part.castShadow = true
      part.receiveShadow = true
      part.computeBoundingSphere()
      meshes.push(part)
    })
    return meshes
  }, [scene])

  // The geometry and materials belong to the cached model: only the instances go.
  useEffect(() => () => parts.forEach((part) => part.dispose()), [parts])

  return (
    <group>
      {parts.map((part) => (
        <primitive key={part.uuid} object={part} />
      ))}
    </group>
  )
}

useGLTF.preload(WHEEL_URL)
