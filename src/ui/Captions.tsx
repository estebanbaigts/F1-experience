import { directorStore } from '../director/director'
import { useStore } from '../lib/store'
import type { Caption } from '../scenes/act1-garage/shots'
import styles from './Captions.module.css'

/** Technical caption for the current shot. Keyed so each caption plays its own entrance. */
export function Captions({ captions }: { captions: readonly Caption[] }) {
  const index = useStore(directorStore, (s) => s.caption)
  const caption = captions[index]

  return (
    <div className={styles.root} aria-live="polite">
      {caption && (
        <article key={caption.index} className={styles.caption}>
          <p className={styles.index}>
            {caption.index} <span>/ {String(captions.length).padStart(2, '0')}</span>
          </p>
          <h2 className={styles.title}>{caption.title}</h2>
          <p className={styles.body}>{caption.body}</p>
        </article>
      )}
    </div>
  )
}
