import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import { SRGBColorSpace } from 'three'
import { directorStore, type Caption } from '../director/director'
import { DirectorFrame } from '../director/DirectorFrame'
import { ScrollDriver } from '../director/ScrollDriver'
import { PostFX } from '../fx/PostFX'
import { useStore } from '../lib/store'
import { Act1Garage } from '../scenes/act1-garage/Act1Garage'
import { ACT1_CAPTIONS } from '../scenes/act1-garage/shots'
import { Act2Grid } from '../scenes/act2-grid/Act2Grid'
import { preloadGrid } from '../scenes/act2-grid/preload'
import { ACT2_CAPTIONS } from '../scenes/act2-grid/shots'
import { Captions } from '../ui/Captions'
import { EndCard } from '../ui/EndCard'
import { FilmTimeline } from '../ui/FilmTimeline'
import { RaceHud } from '../ui/hud/RaceHud'
import { Loader } from '../ui/Loader'
import { TitleCard } from '../ui/TitleCard'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'
import { uiStore } from './ui-store'

/** DPR steps between 1 and the tier's maximum, as the frame rate allows. */
const DPR_STEPS = 4

/** Captions of each act, in film order (ACTS). */
const CAPTIONS: readonly (readonly Caption[])[] = [ACT1_CAPTIONS, ACT2_CAPTIONS]

/** Rendered while an act's assets download: lets the loader show itself. */
function Waiting() {
  useEffect(() => {
    uiStore.set({ waiting: true })
    return () => uiStore.set({ waiting: false })
  }, [])
  return null
}

export default function Experience() {
  const quality = useQuality()
  // Sharpness first: start at the tier's full pixel ratio, step down only if frames drop.
  const [dprFactor, setDprFactor] = useState(1)
  const dpr = 1 + (quality.maxDpr - 1) * dprFactor
  const act = useStore(directorStore, (s) => s.act)
  const revealed = useStore(uiStore, (s) => s.revealed)
  const captions = CAPTIONS[act] ?? ACT1_CAPTIONS

  // Once the garage is on screen, the next act downloads in the background.
  useEffect(() => {
    if (revealed) preloadGrid()
  }, [revealed])

  return (
    <>
      <div className={styles.stage}>
        <Canvas
          className={styles.canvas}
          dpr={[1, dpr]}
          shadows="percentage"
          gl={{ antialias: false, powerPreference: 'high-performance', outputColorSpace: SRGBColorSpace }}
          camera={{ fov: 24, near: 0.1, far: 200, position: [6, 1.4, 6] }}
        >
          <color attach="background" args={['#050506']} />
          <DirectorFrame />
          {/* One act on stage at a time; both are dark where they meet, so the swap is invisible. */}
          <Suspense fallback={<Waiting />}>
            {act === 0 && <Act1Garage />}
            {act === 1 && <Act2Grid />}
          </Suspense>
          <PostFX />
          <PerformanceMonitor
            factor={1}
            step={1 / DPR_STEPS}
            onChange={({ factor }) => setDprFactor(Math.round(factor * DPR_STEPS) / DPR_STEPS)}
            // Already at the lowest pixel ratio and still too slow: drop to the next quality tier.
            onDecline={({ factor }) => {
              if (factor === 0) degradeQuality()
            }}
          />
        </Canvas>
        <TitleCard />
        <RaceHud />
        <Captions key={act} captions={captions} />
        <FilmTimeline slides={captions} />
        <EndCard />
        <Loader />
      </div>
      <ScrollDriver />
    </>
  )
}
