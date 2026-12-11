import { ACTS, FILM } from '../director/director'
import { filmStore, goToAct } from '../director/film'
import { useStore } from '../lib/store'
import styles from './EndCard.module.css'

type FilmEntry = (typeof FILM)[number]
const last: FilmEntry = FILM[ACTS.length - 1]!
/** The act after the last one produced, if the film is not complete. */
const next: FilmEntry | undefined = (FILM as readonly FilmEntry[])[ACTS.length]
/** The grid: replaying the race starts from the lights. */
const GRID_ACT = 1

/** Shown once the last act ends: what the film was, and ways to watch it again. */
export function EndCard() {
  const visible = useStore(filmStore, (s) => s.ended)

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
      <div className={styles.actions}>
        <button className={styles.replay} type="button" onClick={() => goToAct(GRID_ACT)} tabIndex={visible ? 0 : -1}>
          Rejouer le départ
        </button>
        <button className={styles.replay} type="button" onClick={() => goToAct(0)} tabIndex={visible ? 0 : -1}>
          Retour au garage
        </button>
      </div>
    </section>
  )
}
