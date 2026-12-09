import styles from './Fallback.module.css'

/** Shown when WebGL 2 is unavailable: same story, told without real-time 3D. */
export function Fallback() {
  return (
    <main className={styles.root}>
      <p className={styles.kicker}>LIGHTS OUT : film interactif F1 2026</p>
      <h1 className={styles.title}>Ce film a besoin de WebGL.</h1>
      <p className={styles.body}>
        Votre navigateur ou votre appareil ne permet pas d'afficher la 3D en temps réel. Essayez un navigateur récent
        (Chrome, Edge, Firefox ou Safari) avec l'accélération matérielle activée.
      </p>
    </main>
  )
}
