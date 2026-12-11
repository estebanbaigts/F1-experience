export type QualityTier = 'high' | 'medium' | 'low'

export interface QualityProfile {
  readonly tier: QualityTier
  /** Upper bound for the device pixel ratio (lowered at runtime when the frame rate drops). */
  readonly maxDpr: number
  /** Reflective floor (costly extra render pass). */
  readonly reflections: boolean
  /** Rectangular area lights for the studio strips. */
  readonly areaLights: boolean
  readonly bloom: boolean
  readonly filmGrain: boolean
  readonly antialias: boolean
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  high: { tier: 'high', maxDpr: 2, reflections: true, areaLights: true, bloom: true, filmGrain: true, antialias: true },
  medium: { tier: 'medium', maxDpr: 2, reflections: true, areaLights: true, bloom: true, filmGrain: false, antialias: true },
  low: { tier: 'low', maxDpr: 1.5, reflections: false, areaLights: false, bloom: false, filmGrain: false, antialias: false },
}

export interface DeviceHints {
  readonly coarsePointer: boolean
  readonly viewportWidth: number
  readonly hardwareConcurrency: number
  /** `navigator.connection.effectiveType` when exposed. */
  readonly effectiveType?: string
  readonly saveData?: boolean
}

/** First guess from cheap hints; refined at runtime by the frame-rate monitor. */
export function pickQualityTier(hints: DeviceHints): QualityTier {
  if (hints.saveData || hints.effectiveType === 'slow-2g' || hints.effectiveType === '2g') return 'low'
  // Phones start sharp and smooth-edged: the frame-rate monitor steps down if one cannot keep up.
  // (Safari reports few cores even on fast iPhones, so the core count says little there.)
  if (hints.coarsePointer && hints.viewportWidth < 900) return 'medium'
  if (hints.hardwareConcurrency <= 4) return 'medium'
  return 'high'
}

export function lowerTier(tier: QualityTier): QualityTier {
  return tier === 'high' ? 'medium' : 'low'
}
