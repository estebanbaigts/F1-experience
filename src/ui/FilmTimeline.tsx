import { uiStore } from '../app/ui-store'
import { ACTS, directorStore, FILM } from '../director/director'
import { filmStore, goToAct, slideHandler } from '../director/film'
import { L, useT, type Text } from '../i18n/lang'
import { useStore } from '../lib/store'
import styles from './FilmTimeline.module.css'

/** A moment of an act the visitor can jump to (one per caption). */
export interface Slide {
  readonly from: number
  readonly to: number
  readonly title: Text
}

type ActState = 'current' | 'done' | 'ready' | 'pending'

/**
 * The film as a chapter strip along the bottom edge: three acts, the current one opened up into
 * its slides. Acts and slides are buttons: an act opens from its start, a slide shows its moment
 * (a part of the car in the garage, a corner of the lap).
 */
export function FilmTimeline({ slides }: { slides: readonly Slide[] }) {
  const revealed = useStore(uiStore, (s) => s.revealed)
  const act = useStore(filmStore, (s) => s.act)
  const local = useStore(directorStore, (s) => s.local)
  const caption = useStore(directorStore, (s) => s.caption)
  const current = FILM[act]
  const t = useT()

  return (
    <nav className={styles.root} aria-label={t(L('Film chapters', 'Chapitres du film'))} data-revealed={revealed}>
      <ol className={styles.acts}>
        {FILM.map((entry, i) => {
          const state: ActState = i >= ACTS.length ? 'pending' : i === act ? 'current' : i < act ? 'done' : 'ready'
          const fill = state === 'current' ? local : state === 'done' ? 1 : 0
          const head = (
            <>
              <span className={styles.numeral}>{entry.numeral}</span>
              <span className={styles.title}>{entry.title}</span>
              {state === 'pending' && <span className="visually-hidden">{t(L(' (in production)', ' (en production)'))}</span>}
            </>
          )
          return (
            <li key={entry.numeral} className={styles.act} data-state={state}>
              {state === 'done' || state === 'ready' ? (
                <button type="button" className={`${styles.head} ${styles.jump}`} onClick={() => goToAct(i)} aria-label={`${t(L('Act', 'Acte'))} ${entry.numeral} · ${entry.title}`}>
                  {head}
                </button>
              ) : (
                <p className={styles.head} aria-current={state === 'current' ? 'step' : undefined}>
                  {head}
                </p>
              )}
              <div className={styles.track}>
                <span className={styles.fill} style={{ transform: `scaleX(${fill})` }} />
                {state === 'current' &&
                  slides.map((slide, k) => (
                    <button
                      key={slide.title.en}
                      type="button"
                      className={styles.slide}
                      style={{ left: `${slide.from * 100}%`, width: `${(slide.to - slide.from) * 100}%` }}
                      data-active={k === caption}
                      aria-current={k === caption ? 'step' : undefined}
                      aria-label={`${String(k + 1).padStart(2, '0')} · ${t(slide.title)}`}
                      onClick={() => slideHandler.current?.(k)}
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
