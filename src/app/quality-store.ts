import { lowerTier, pickQualityTier, QUALITY_PROFILES, type QualityProfile, type QualityTier } from '../config/quality'
import { createStore, useStore } from '../lib/store'
import { readDeviceHints } from './capabilities'

/** `?quality=low|medium|high` forces a tier (QA, comparisons on one machine). */
function forcedTier(): QualityTier | null {
  const value = new URLSearchParams(window.location.search).get('quality')
  return value === 'low' || value === 'medium' || value === 'high' ? value : null
}

const forced = forcedTier()

export const qualityStore = createStore<{ profile: QualityProfile }>({
  profile: QUALITY_PROFILES[forced ?? pickQualityTier(readDeviceHints())],
})

/** Called when the frame-rate monitor reports sustained drops. */
export function degradeQuality(): void {
  if (forced) return
  const current = qualityStore.get().profile.tier
  qualityStore.set({ profile: QUALITY_PROFILES[lowerTier(current)] })
}

export function useQuality(): QualityProfile {
  return useStore(qualityStore, (s) => s.profile)
}
