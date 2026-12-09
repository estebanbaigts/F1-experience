import { ACTS, directorStore, FILM } from '../director/director'
import { useStore } from '../lib/store'
import styles from './EndCard.module.css'

const last = FILM[ACTS.length - 1]!
const next = FILM[ACTS.length]

/** Shown once the last produced act ends: honest about what comes next, and lets the visitor replay. */
export function EndCard() {
  const visible = useStore(directorStore, (s) => s.progress >= 0.97)

  const replay = () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
  }

  return (
    <section className={styles.root} data-visible={visible} aria-hidden={!visible}>
      <p className={styles.kicker}>Fin de l'acte {last.numeral}</p>
      {next && <h2 className={styles.title}>{next.title}</h2>}
      {next && <p className={styles.next}>Acte {next.numeral} — en production</p>}
      <button className={styles.replay} type="button" onClick={replay} tabIndex={visible ? 0 : -1}>
        Revoir le film
      </button>
    </section>
  )
}
