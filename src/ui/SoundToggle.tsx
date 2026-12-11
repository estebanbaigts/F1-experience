import { useEffect } from 'react'
import { useQuality } from '../app/quality-store'
import { audioStore, setVoiceCount, toggleSound } from '../audio/audio'
import type { QualityTier } from '../config/quality'
import { useStore } from '../lib/store'
import styles from './SoundToggle.module.css'

/** Cars heard at once, by quality tier. */
const VOICES: Readonly<Record<QualityTier, number>> = { high: 8, medium: 6, low: 4 }

/**
 * Sound is off until the visitor asks for it: this button, or the M key. Nothing is created or
 * played before.
 */
export function SoundToggle() {
  const { supported, enabled } = useStore(audioStore, (s) => s)
  const { tier } = useQuality()

  useEffect(() => {
    setVoiceCount(VOICES[tier])
  }, [tier])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'm' && event.key !== 'M') return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select')) return
      toggleSound()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!supported) return null
  return (
    <button
      type="button"
      className={styles.root}
      data-on={enabled}
      onClick={toggleSound}
      aria-keyshortcuts="M"
      title="Raccourci : M"
    >
      <span className={styles.bars} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span className={styles.label}>{enabled ? 'Couper le son' : 'Activer le son'}</span>
    </button>
  )
}
