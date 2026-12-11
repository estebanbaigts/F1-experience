import { L, useT } from '../i18n/lang'
import styles from './Fallback.module.css'

/** Shown when WebGL 2 is unavailable: same story, told without real-time 3D. */
export function Fallback() {
  const t = useT()
  return (
    <main className={styles.root}>
      <p className={styles.kicker}>{t(L('LIGHTS OUT: an interactive F1 2026 film', 'LIGHTS OUT : film interactif F1 2026'))}</p>
      <h1 className={styles.title}>{t(L('This film needs WebGL.', 'Ce film a besoin de WebGL.'))}</h1>
      <p className={styles.body}>
        {t(
          L(
            'Your browser or device cannot show real-time 3D. Try a recent browser (Chrome, Edge, Firefox or Safari) with hardware acceleration turned on.',
            "Votre navigateur ou votre appareil ne permet pas d'afficher la 3D en temps réel. Essayez un navigateur récent (Chrome, Edge, Firefox ou Safari) avec l'accélération matérielle activée.",
          ),
        )}
      </p>
    </main>
  )
}
