import { directorStore, type Caption } from '../director/director'
import { filmStore } from '../director/film'
import { useT } from '../i18n/lang'
import { useStore } from '../lib/store'
import styles from './Captions.module.css'

/** Technical caption for the current shot. Keyed so each caption plays its own entrance. */
export function Captions({ captions }: { captions: readonly Caption[] }) {
  const index = useStore(directorStore, (s) => s.caption)
  // The end card takes the screen once the film is over.
  const ended = useStore(filmStore, (s) => s.ended)
  const caption = ended ? undefined : captions[index]
  const t = useT()

  return (
    <div className={styles.root} aria-live="polite">
      {caption && (
        <article key={caption.index} className={styles.caption}>
          <p className={styles.index}>
            {caption.index} <span>/ {String(captions.length).padStart(2, '0')}</span>
          </p>
          <h2 className={styles.title}>{t(caption.title)}</h2>
          {caption.body.en && <p className={styles.body}>{t(caption.body)}</p>}
        </article>
      )}
    </div>
  )
}
