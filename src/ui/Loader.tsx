import { useProgress } from '@react-three/drei'
import { uiStore } from '../app/ui-store'
import { L, useT } from '../i18n/lang'
import { useStore } from '../lib/store'
import styles from './Loader.module.css'

/**
 * Minimal technical counter while the first act's assets download, or when the visitor reaches
 * an act before its assets are ready. Background preloading of later acts stays silent.
 */
export function Loader() {
  const { active, progress } = useProgress()
  const revealed = useStore(uiStore, (s) => s.revealed)
  const waiting = useStore(uiStore, (s) => s.waiting)
  const visible = active && (!revealed || waiting)
  const t = useT()
  return (
    <div className={styles.root} data-active={visible} role="status" aria-live="polite">
      <span className={styles.label}>{t(L('Loading', 'Chargement'))}</span>
      <span className={styles.value}>{String(Math.round(progress)).padStart(3, '0')}</span>
      <span className={styles.bar} style={{ transform: `scaleX(${progress / 100})` }} aria-hidden="true" />
    </div>
  )
}
