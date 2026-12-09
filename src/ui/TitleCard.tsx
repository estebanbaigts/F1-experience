import { uiStore } from '../app/ui-store'
import { directorStore } from '../director/director'
import { useStore } from '../lib/store'
import styles from './TitleCard.module.css'

/** Opening title, revealed once the studio lights have struck. */
export function TitleCard() {
  const revealed = useStore(uiStore, (s) => s.revealed)
  // The title belongs to the opening shot: it leaves as soon as the camera starts moving.
  const left = useStore(directorStore, (s) => s.progress > 0.015)

  return (
    <div className={styles.root} data-revealed={revealed} data-left={left}>
      <header className={styles.top}>
        <span className={styles.mark}>APEX</span>
        <span className={styles.meta}>Saison 2026 · Film interactif en sept actes</span>
      </header>

      <div className={styles.title}>
        <p className={styles.act}>
          <span className={styles.signal} aria-hidden="true" />
          Acte I — The Garage
        </p>
        <h1 className={styles.headline}>
          <span className={styles.line}>
            <span>APEX</span>
          </span>
        </h1>
        <p className={styles.sub}>The Racing Experience</p>
      </div>

      <footer className={styles.bottom}>
        <p className={styles.notice}>Projet indépendant de portfolio — non affilié à la Formula 1, à la FIA ou aux écuries.</p>
        <p className={styles.cue}>
          Faites défiler pour entrer
          <span className={styles.cueLine} aria-hidden="true" />
        </p>
      </footer>
    </div>
  )
}
