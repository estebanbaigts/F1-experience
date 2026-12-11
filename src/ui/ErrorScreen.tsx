import { Component, type ReactNode } from 'react'
import { L, useT, useLang } from '../i18n/lang'
import { describeError } from './describeError'
import styles from './Fallback.module.css'

/** Shown instead of the film when it fails to start: what failed, and a way to try again. */
export function ErrorScreen({ error }: { error: unknown }) {
  const t = useT()
  const lang = useLang()
  return (
    <main className={styles.root} role="alert">
      <p className={styles.kicker}>{t(L('LIGHTS OUT: an interactive F1 2026 film', 'LIGHTS OUT : film interactif F1 2026'))}</p>
      <h1 className={styles.title}>{t(L('The film could not start.', "Le film n'a pas pu démarrer."))}</h1>
      <p className={styles.body}>
        {t(
          L(
            'Something could not be loaded. Reload the page; if the error comes back, here is its cause:',
            "Un élément n'a pas pu être chargé. Rechargez la page ; si l'erreur revient, voici sa cause :",
          ),
        )}
      </p>
      <p className={styles.detail}>{describeError(error, lang)}</p>
      <button type="button" className={styles.action} onClick={() => location.reload()}>
        {t(L('Reload', 'Recharger'))}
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
