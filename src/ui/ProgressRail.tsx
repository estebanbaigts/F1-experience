import { ACTS, directorStore, locateAct, TOTAL_ACTS } from '../director/director'
import { useStore } from '../lib/store'
import styles from './ProgressRail.module.css'

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

/** Film progress: seven acts, the produced ones filled as the visitor advances. */
export function ProgressRail() {
  const progress = useStore(directorStore, (s) => s.progress)
  const { act, local } = locateAct(progress)
  const current = ACTS[act]

  return (
    <nav className={styles.root} aria-label="Progression du film">
      <p className={styles.label}>
        Acte {current?.numeral} — {current?.title}
      </p>
      <ol className={styles.acts}>
        {NUMERALS.slice(0, TOTAL_ACTS).map((n, i) => (
          <li key={n} className={styles.act} data-state={i < ACTS.length ? (i === act ? 'current' : 'ready') : 'pending'}>
            <span className={styles.numeral}>{n}</span>
            <span className={styles.track}>
              {i === act && <span className={styles.fill} style={{ transform: `scaleY(${local})` }} />}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
