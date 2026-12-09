import { lowerTier, pickQualityTier, QUALITY_PROFILES, type QualityProfile } from '../config/quality'
import { createStore, useStore } from '../lib/store'
import { readDeviceHints } from './capabilities'

export const qualityStore = createStore<{ profile: QualityProfile }>({
  profile: QUALITY_PROFILES[pickQualityTier(readDeviceHints())],
})

/** Called when the frame-rate monitor reports sustained drops. */
export function degradeQuality(): void {
  const current = qualityStore.get().profile.tier
  qualityStore.set({ profile: QUALITY_PROFILES[lowerTier(current)] })
}

export function useQuality(): QualityProfile {
  return useStore(qualityStore, (s) => s.profile)
}
