import { ACTS, directorStore, FILM, globalProgress } from '../director/director'
import { useStore } from '../lib/store'
import styles from './EndCard.module.css'

type FilmEntry = (typeof FILM)[number]
const last: FilmEntry = FILM[ACTS.length - 1]!
/** The act after the last one produced, if the film is not complete. */
const next: FilmEntry | undefined = (FILM as readonly FilmEntry[])[ACTS.length]
/** Once the last act's race has stopped on its final image. */
const SHOW_AT = globalProgress(ACTS.length - 1, 0.9)

/** Shown once the last act ends: what the film was, and a way to watch it again. */
export function EndCard() {
  const visible = useStore(directorStore, (s) => s.progress >= SHOW_AT)

  const replay = () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
  }

  return (
    <section className={styles.root} data-visible={visible} aria-hidden={!visible}>
      {next ? (
        <>
          <p className={styles.kicker}>Fin de l'acte {last.numeral}</p>
          <h2 className={styles.title}>{next.title}</h2>
          <p className={styles.next}>Acte {next.numeral} : en production</p>
        </>
      ) : (
        <>
          <p className={styles.kicker}>Fin</p>
          <h2 className={styles.title}>Lights Out</h2>
          <p className={styles.next}>Une course imaginaire à Spa-Francorchamps, sur le règlement technique 2026.</p>
          <p className={styles.next}>Projet indépendant, sans lien avec la Formule 1, la FIA ou les écuries.</p>
        </>
      )}
      <button className={styles.replay} type="button" onClick={replay} tabIndex={visible ? 0 : -1}>
        Revoir le film
      </button>
    </section>
  )
}
