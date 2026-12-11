import { uiStore } from '../app/ui-store'
import { filmStore } from '../director/film'
import { L, useT } from '../i18n/lang'
import { useStore } from '../lib/store'
import styles from './TitleCard.module.css'

/** Opening title, revealed once the studio lights have struck. */
export function TitleCard() {
  const revealed = useStore(uiStore, (s) => s.revealed)
  // The title belongs to the opening shot: it leaves as soon as the visitor takes the camera.
  const explored = useStore(uiStore, (s) => s.explored)
  const act = useStore(filmStore, (s) => s.act)
  const left = explored || act > 0
  const t = useT()

  return (
    <div className={styles.root} data-revealed={revealed} data-left={left}>
      <div className={styles.title}>
        <h1 className={styles.headline}>
          <span className={styles.line}>
            <span>Lights</span>
          </span>
          <span className={styles.line}>
            <span>Out</span>
          </span>
        </h1>
        <p className={styles.sub}>{t(L('2026 season · One lap of Spa', 'Saison 2026 · Un tour de Spa'))}</p>
      </div>

      <footer className={styles.bottom}>
        <p className={styles.notice}>
          {t(
            L(
              'Independent portfolio project: not affiliated with Formula 1, the FIA or the teams.',
              'Projet indépendant de portfolio : non affilié à la Formula 1, à la FIA ni aux écuries.',
            ),
          )}
        </p>
      </footer>
    </div>
  )
}
