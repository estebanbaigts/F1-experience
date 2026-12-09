import { uiStore } from '../app/ui-store'
import { ACTS, directorStore, FILM, globalProgress, locateAct } from '../director/director'
import { scrollToProgress } from '../director/scrollTo'
import { useStore } from '../lib/store'
import styles from './FilmTimeline.module.css'

/** A moment of an act the visitor can jump to (one per caption). */
export interface Slide {
  readonly from: number
  readonly to: number
  readonly title: string
}

type ActState = 'current' | 'done' | 'ready' | 'pending'

/**
 * The film as a chapter strip along the bottom edge: seven acts, the current one opened up into
 * its slides. Slides are buttons: clicking one scrolls to it, the camera follows.
 */
export function FilmTimeline({ slides }: { slides: readonly Slide[] }) {
  const revealed = useStore(uiStore, (s) => s.revealed)
  const progress = useStore(directorStore, (s) => s.progress)
  const caption = useStore(directorStore, (s) => s.caption)
  const { act, local } = locateAct(progress)
  const current = FILM[act]

  return (
    <nav className={styles.root} aria-label="Chapitres du film" data-revealed={revealed}>
      <ol className={styles.acts}>
        {FILM.map((entry, i) => {
          const state: ActState = i >= ACTS.length ? 'pending' : i === act ? 'current' : i < act ? 'done' : 'ready'
          const fill = state === 'current' ? local : state === 'done' ? 1 : 0
          return (
            <li key={entry.numeral} className={styles.act} data-state={state}>
              <p className={styles.head}>
                <span className={styles.numeral}>{entry.numeral}</span>
                <span className={styles.title}>{entry.title}</span>
                {state === 'pending' && <span className="visually-hidden"> (en production)</span>}
              </p>
              <div className={styles.track}>
                <span className={styles.fill} style={{ transform: `scaleX(${fill})` }} />
                {state === 'current' &&
                  slides.map((slide, k) => (
                    <button
                      key={slide.title}
                      type="button"
                      className={styles.slide}
                      style={{ left: `${slide.from * 100}%`, width: `${(slide.to - slide.from) * 100}%` }}
                      data-active={k === caption}
                      aria-current={k === caption ? 'step' : undefined}
                      aria-label={`${String(k + 1).padStart(2, '0')} · ${slide.title}`}
                      onClick={() => scrollToProgress(globalProgress(i, (slide.from + slide.to) / 2))}
                    />
                  ))}
              </div>
            </li>
          )
        })}
      </ol>
      <p className={styles.counter} aria-hidden="true">
        {current?.numeral} / {FILM.length}
      </p>
    </nav>
  )
}
