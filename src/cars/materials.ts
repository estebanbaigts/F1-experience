import {
  CanvasTexture,
  Color,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three'
import type { Livery, LiveryPattern } from '../data/teams'

const PATTERN_INDEX: Record<LiveryPattern, number> = {
  'lower-split': 0,
  'lateral-split': 1,
  'longitudinal-fade': 2,
}

const LIVERY_GLSL = /* glsl */ `
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform float uPattern;
uniform float uSplit;
uniform float uStripe;
varying vec3 vCarPos;

vec3 liveryColor(vec3 p) {
  // Screen-space derivatives keep the edges crisp but anti-aliased at any distance.
  float aa = max(fwidth(p.y), fwidth(p.x)) * 1.5 + 0.0015;
  vec3 col;
  if (uPattern < 0.5) {
    col = mix(uSecondary, uPrimary, smoothstep(uSplit - aa, uSplit + aa, p.y));
  } else if (uPattern < 1.5) {
    col = mix(uPrimary, uSecondary, smoothstep(-aa, aa, p.x));
  } else {
    float t = smoothstep(-1.6, 1.4, p.z + (p.y - uSplit) * 0.9);
    col = mix(uSecondary, uPrimary, t);
  }
  if (uStripe > 0.0) {
    // Centreline stripe over the top surfaces, and a pinstripe along the split line.
    float stripe = (1.0 - smoothstep(uStripe * 0.5 - aa, uStripe * 0.5 + aa, abs(p.x))) * step(0.5, p.y);
    float pin = uPattern < 0.5 ? 1.0 - smoothstep(0.006 - aa, 0.006 + aa, abs(p.y - uSplit - 0.012)) : 0.0;
    col = mix(col, uAccent, max(stripe, pin));
  }
  return col;
}
`

/** Car paint whose colour comes from the livery data, evaluated per pixel in car space. */
export function createLiveryMaterial(livery: Livery): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  })
  const uniforms = {
    uPrimary: { value: new Color(livery.primary) },
    uSecondary: { value: new Color(livery.secondary) },
    uAccent: { value: new Color(livery.accent) },
    uPattern: { value: PATTERN_INDEX[livery.pattern] },
    uSplit: { value: livery.splitHeight },
    uStripe: { value: livery.stripeWidth },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCarPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarPos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LIVERY_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= liveryColor(vCarPos);')
  }
  // All livery materials share one program; the colours only change uniforms.
  material.customProgramCacheKey = () => 'apex-livery'
  return material
}

let carbonWeave: Texture | null = null

/** 2×2 twill weave drawn once on a canvas: used as a subtle bump map. */
function getCarbonWeave(): Texture {
  if (carbonWeave) return carbonWeave
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  const cell = size / 8
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const horizontal = (x + y) % 4 < 2
      const g = ctx.createLinearGradient(x * cell, y * cell, horizontal ? (x + 1) * cell : x * cell, horizontal ? y * cell : (y + 1) * cell)
      g.addColorStop(0, '#3a3a3a')
      g.addColorStop(0.5, horizontal ? '#9a9a9a' : '#6a6a6a')
      g.addColorStop(1, '#3a3a3a')
      ctx.fillStyle = g
      ctx.fillRect(x * cell, y * cell, cell, cell)
    }
  }
  carbonWeave = new CanvasTexture(canvas)
  carbonWeave.wrapS = carbonWeave.wrapT = RepeatWrapping
  carbonWeave.repeat.set(24, 24)
  carbonWeave.colorSpace = SRGBColorSpace
  carbonWeave.anisotropy = 4
  return carbonWeave
}

export interface CarMaterials {
  readonly carbon: MeshPhysicalMaterial
  readonly black: MeshStandardMaterial
  readonly tyre: MeshStandardMaterial
  readonly rim: MeshStandardMaterial
  readonly band: MeshStandardMaterial
  readonly visor: MeshPhysicalMaterial
  readonly light: MeshStandardMaterial
}

/** Materials shared by every car on the grid. */
export function createSharedMaterials(): CarMaterials {
  const weave = getCarbonWeave()
  return {
    carbon: new MeshPhysicalMaterial({
      color: 0x101114,
      roughness: 0.5,
      bumpMap: weave,
      bumpScale: 0.05,
      metalness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
    black: new MeshStandardMaterial({ color: 0x030304, roughness: 0.75 }),
    tyre: new MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.88, metalness: 0 }),
    rim: new MeshStandardMaterial({ color: 0x17181b, roughness: 0.28, metalness: 0.85 }),
    band: new MeshStandardMaterial({ color: 0xd8261c, roughness: 0.6 }),
    visor: new MeshPhysicalMaterial({ color: 0x050608, roughness: 0.05, metalness: 0.6, clearcoat: 1, iridescence: 0.6 }),
    light: new MeshStandardMaterial({ color: 0x220000, emissive: 0xff1a10, emissiveIntensity: 6, toneMapped: false }),
  }
}

export function disposeMaterials(materials: CarMaterials): void {
  Object.values(materials).forEach((m) => m.dispose())
}

export function createAccentMaterial(color: string): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 })
}
