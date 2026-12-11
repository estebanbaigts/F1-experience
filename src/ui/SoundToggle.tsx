import { useEffect } from 'react'
import { useQuality } from '../app/quality-store'
import { audioStore, setVoiceCount, toggleSound } from '../audio/audio'
import type { QualityTier } from '../config/quality'
import { L, useT } from '../i18n/lang'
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
  const t = useT()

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
      title={t(L('Shortcut: M', 'Raccourci : M'))}
    >
      <svg className={styles.speaker} viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1 4.2h2.4L6.6 1.5v9L3.4 7.8H1z" fill="currentColor" />
        {!enabled && <path d="M8.2 4.2l3 3.6m0-3.6l-3 3.6" stroke="currentColor" strokeWidth="1.1" fill="none" />}
      </svg>
      <span className={styles.bars} aria-hidden="true" data-on={enabled}>
        <span />
        <span />
        <span />
        <span />
      </span>
      <span className={styles.label}>{t(enabled ? L('Mute', 'Couper le son') : L('Enable sound', 'Activer le son'))}</span>
    </button>
  )
}
