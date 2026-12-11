import { Component, type ReactNode } from 'react'
import { describeError } from './describeError'
import styles from './Fallback.module.css'

/** Shown instead of the film when it fails to start: what failed, and a way to try again. */
export function ErrorScreen({ error }: { error: unknown }) {
  return (
    <main className={styles.root} role="alert">
      <p className={styles.kicker}>LIGHTS OUT : film interactif F1 2026</p>
      <h1 className={styles.title}>Le film n'a pas pu démarrer.</h1>
      <p className={styles.body}>Un élément n'a pas pu être chargé. Rechargez la page ; si l'erreur revient, voici sa cause :</p>
      <p className={styles.detail}>{describeError(error)}</p>
      <button type="button" className={styles.action} onClick={() => location.reload()}>
        Recharger
      </button>
    </main>
  )
}

/** Catches any error of the film (3D scene included) and shows ErrorScreen instead of a black page. */
export class FilmErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  componentDidCatch(error: unknown) {
    console.error('LIGHTS OUT could not start:', error)
  }

  render() {
    return this.state.error ? <ErrorScreen error={this.state.error} /> : this.props.children
  }
}
