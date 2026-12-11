import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { uiStore } from '../../app/ui-store'
import { filmStore, slideHandler } from '../../director/film'
import { L, useT } from '../../i18n/lang'
import { ACT1_CAPTIONS, ACT1_SPOTS } from './shots'
import { garageView } from './view'
import styles from './Hotspots.module.css'

const ACT = 0
const toCamera = new Vector3()
const normal = new Vector3()

/**
 * The points of interest of the garage: a numbered marker on each part of the car the captions
 * talk about. A click flies the camera there (the caption's slide). A marker fades out when its
 * part faces away from the camera, and they all go while the visitor leaves for the grid.
 */
export function Hotspots() {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const t = useT()

  useFrame(({ camera }) => {
    const shown = filmStore.get().act === ACT && uiStore.get().revealed && garageView.leftAt < 0
    ACT1_SPOTS.forEach((spot, i) => {
      const button = buttons.current[i]
      if (!button) return
      toCamera.copy(camera.position).sub(normal.set(...spot.point)).normalize()
      const facing = normal.set(...spot.normal).normalize().dot(toCamera)
      const opacity = shown ? MathUtils.smoothstep(facing, -0.1, 0.35) : 0
      if (Math.abs(Number(button.style.opacity || 0) - opacity) > 0.01) button.style.opacity = opacity.toFixed(2)
      const usable = opacity > 0.4
      if (button.tabIndex !== (usable ? 0 : -1)) {
        button.tabIndex = usable ? 0 : -1
        button.style.pointerEvents = usable ? 'auto' : 'none'
        button.setAttribute('aria-hidden', String(!usable))
      }
      const active = String(garageView.focus === spot.caption)
      if (button.dataset.active !== active) button.dataset.active = active
    })
  })

  return (
    <>
      {ACT1_SPOTS.map((spot, i) => {
        const caption = ACT1_CAPTIONS[spot.caption]!
        return (
          <Html key={spot.caption} position={spot.point} center zIndexRange={[2, 0]}>
            <button
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              className={styles.spot}
              style={{ opacity: 0, pointerEvents: 'none' }}
              tabIndex={-1}
              aria-hidden="true"
              aria-label={t(L(`Show: ${t(caption.title)}`, `Voir : ${t(caption.title)}`))}
              onClick={() => slideHandler.current?.(spot.caption)}
            >
              <span className={styles.dot}>{caption.index}</span>
              <span className={styles.label}>{t(caption.title)}</span>
            </button>
          </Html>
        )
      })}
    </>
  )
}
