import { useProgress } from '@react-three/drei'
import styles from './Loader.module.css'

/** Minimal technical counter while the first act's assets download. */
export function Loader() {
  const { active, progress } = useProgress()
  return (
    <div className={styles.root} data-active={active} role="status" aria-live="polite">
      <span className={styles.label}>Chargement</span>
      <span className={styles.value}>{String(Math.round(progress)).padStart(3, '0')}</span>
      <span className={styles.bar} style={{ transform: `scaleX(${progress / 100})` }} aria-hidden="true" />
    </div>
  )
}
