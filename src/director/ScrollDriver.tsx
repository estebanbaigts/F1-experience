import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { ACTS, directorFrame } from './director'
import styles from './ScrollDriver.module.css'

gsap.registerPlugin(ScrollTrigger)

const SCREENS = ACTS.reduce((n, a) => n + a.screens, 0)

/**
 * The film's length in scroll. Native scrolling is never hijacked: ScrollTrigger only
 * reads it, and the 3D scene eases towards that position every frame.
 */
export function ScrollDriver() {
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        directorFrame.target = self.progress
      },
    })
    directorFrame.target = trigger.progress
    return () => trigger.kill()
  }, [])

  return <div ref={track} className={styles.track} style={{ height: `${SCREENS * 100}svh` }} aria-hidden="true" />
}
