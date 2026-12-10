import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three'
import { CIRCUIT_URL } from './config'

/** Decals painted over the asphalt (rubber lines, patches): blended, never written to depth. */
const DECAL = /^(groove|asph_patch)/
/** True transparency (glass) keeps its blending and its gloss. */
const GLASS = /glass|LED_Display/i
/**
 * Several metals of the model are near mirrors (roughness ≈ 0.1): under a low sun every rail
 * and roof edge turns into a pinpoint that blooms. A floor on roughness keeps them metallic.
 */
const MIN_ROUGHNESS = 0.6

function prepareMaterial(material: Material): void {
  if (!(material instanceof MeshStandardMaterial)) return
  if (!GLASS.test(material.name)) material.roughness = Math.max(material.roughness, MIN_ROUGHNESS)
  if (!material.transparent) return
  if (DECAL.test(material.name)) {
    material.depthWrite = false
    material.polygonOffset = true
    material.polygonOffsetFactor = -2
    material.polygonOffsetUnits = -2
  } else if (!GLASS.test(material.name)) {
    // Foliage, fences, lattices: cut-out alpha sorts correctly and costs less than blending.
    material.transparent = false
    material.alphaTest = 0.5
    material.depthWrite = true
  }
}

const prepared = new WeakSet<Object3D>()

/** One-time setup of the loaded circuit (the glTF scene is cached and shared). */
function prepareCircuit(scene: Object3D): Object3D {
  if (prepared.has(scene)) return scene
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    o.receiveShadow = true
    const materials: Material[] = Array.isArray(o.material) ? o.material : [o.material]
    materials.forEach(prepareMaterial)
  })
  prepared.add(scene)
  return scene
}

/**
 * The start-finish straight of Spa-Francorchamps: gantry, grid, pit building and main
 * grandstand. Model by Dave Love, CC-BY 4.0 (see CREDITS.md), cut and optimised by
 * `scripts/extract-circuit.mjs`.
 */
export function Circuit() {
  const { scene } = useGLTF(CIRCUIT_URL)
  const circuit = useMemo(() => prepareCircuit(scene), [scene])
  return <primitive object={circuit} dispose={null} />
}
