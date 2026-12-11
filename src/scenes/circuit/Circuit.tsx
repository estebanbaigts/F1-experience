import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import { Mesh, MeshStandardMaterial, type Group, type Material, type Object3D, type Texture } from 'three'
import type { GLTFParser } from 'three-stdlib'
import { LAP } from '../race/track'
import { zoneInView, zoneUrl, zoneView, type ZoneId } from './zones'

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

/** The texture slots the circuit's materials use. */
const SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'] as const
/**
 * One texture per image for the whole circuit. The ten zones share the same image files, but each
 * glTF builds its own textures: without this, every zone sent its copies to the video memory again
 * (≈ 360 MB more over a lap, docs/perf.md).
 */
const shared = new Map<string, Texture>()

function shareTextures(material: Material, parser: GLTFParser): void {
  if (!(material instanceof MeshStandardMaterial)) return
  for (const slot of SLOTS) {
    const texture = material[slot]
    if (!texture) continue
    const index = parser.associations.get(texture)?.textures
    const def = index === undefined ? undefined : parser.json.textures?.[index]
    // The circuit's images are WebP: their index sits in the extension rather than in `source`.
    const source: number | undefined = def?.source ?? def?.extensions?.EXT_texture_webp?.source
    const uri = source === undefined ? undefined : parser.json.images?.[source]?.uri
    if (!def || !uri) continue
    const key = `${uri}|${def.sampler ?? -1}|${texture.colorSpace}`
    const kept = shared.get(key)
    if (!kept) shared.set(key, texture)
    else if (kept !== texture) {
      material[slot] = kept
      // The copy is never drawn: free its decoded image, unless a kept texture shows it too.
      const image: unknown = texture.image
      const inUse = [...shared.values()].some((t) => t.image === image)
      if (!inUse && typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
    }
  }
}

/** One-time setup of a loaded zone (the glTF scene is cached and shared). */
function prepareZone(scene: Object3D, parser: GLTFParser): Object3D {
  if (prepared.has(scene)) return scene
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    o.receiveShadow = true
    const materials: Material[] = Array.isArray(o.material) ? o.material : [o.material]
    materials.forEach((m) => {
      prepareMaterial(m)
      shareTextures(m, parser)
    })
  })
  prepared.add(scene)
  return scene
}

function Zone({ id }: { id: ZoneId }) {
  const { scene, parser } = useGLTF(zoneUrl(id))
  const zone = useMemo(() => prepareZone(scene, parser), [scene, parser])
  const group = useRef<Group>(null)
  // Only the zones near the camera are drawn: the rest of the lap costs nothing but memory.
  useFrame(() => {
    const g = group.current
    if (g) g.visible = zoneInView(id, zoneView.u, LAP)
  })
  return (
    <group ref={group}>
      <primitive object={zone} dispose={null} />
    </group>
  )
}

/**
 * Spa-Francorchamps, the zones a scene needs. Model by Dave Love, CC-BY 4.0 (see CREDITS.md),
 * cut and optimised by `scripts/extract-circuit.mjs`. The scene waits for the zones it opens on
 * (`zones`); the others (`later`) appear as they arrive, without holding the film up.
 */
export function Circuit({ zones, later = [] }: { zones: readonly ZoneId[]; later?: readonly ZoneId[] }) {
  return (
    <>
      {zones.map((id) => (
        <Zone key={id} id={id} />
      ))}
      {later.map((id) => (
        <Suspense key={id} fallback={null}>
          <Zone id={id} />
        </Suspense>
      ))}
    </>
  )
}
