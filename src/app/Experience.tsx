import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import { SRGBColorSpace } from 'three'
import { SoundDirector } from '../audio/SoundDirector'
import { type Caption } from '../director/director'
import { DirectorFrame } from '../director/DirectorFrame'
import { filmStore } from '../director/film'
import { PostFX } from '../fx/PostFX'
import { useStore } from '../lib/store'
import { Act1Garage } from '../scenes/act1-garage/Act1Garage'
import { ACT1_CAPTIONS } from '../scenes/act1-garage/shots'
import { Act2Grid } from '../scenes/act2-grid/Act2Grid'
import { preloadGrid } from '../scenes/act2-grid/preload'
import { ACT2_CAPTIONS } from '../scenes/act2-grid/shots'
import { raceDrawStore } from '../scenes/race/draw'
import { currentLap, RACE_ACT } from '../scenes/race/lap'
import { preloadRace } from '../scenes/race/preload'
import { RaceScene } from '../scenes/race/RaceScene'
import { Captions } from '../ui/Captions'
import { Controls } from '../ui/Controls'
import { EndCard } from '../ui/EndCard'
import { FilmTimeline } from '../ui/FilmTimeline'
import { RaceHud } from '../ui/hud/RaceHud'
import { TimingTower } from '../ui/hud/TimingTower'
import { Loader } from '../ui/Loader'
import { TitleCard } from '../ui/TitleCard'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'
import { uiStore } from './ui-store'
import { useIdle } from './useIdle'

/** DPR steps between 1 and the tier's maximum, as the frame rate allows. */
const DPR_STEPS = 4

/** Captions of the garage and the grid; the race's depend on the draw. */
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
  const act = useStore(filmStore, (s) => s.act)
  const revealed = useStore(uiStore, (s) => s.revealed)
  // During the race, the interface fades out when the visitor leaves the screen alone.
  const playing = useStore(filmStore, (s) => s.act === RACE_ACT && !s.paused && !s.ended)
  const idle = useIdle(playing)
  // The race of this visit, around the visitor's car: a new lap when either changes.
  const { draw, team } = useStore(raceDrawStore, (s) => s)
  const race = act === RACE_ACT ? currentLap() : undefined
  const captions = race?.captions ?? CAPTIONS[act] ?? ACT1_CAPTIONS

  // Once the garage is on screen, the grid downloads in the background, then the whole lap: by
  // the time the visitor calls lights out, the circuit is there.
  useEffect(() => {
    if (!revealed) return
    preloadGrid()
    // Simulating the race takes a tenth of a second: done after the garage's first frames.
    const id = window.setTimeout(() => preloadRace(currentLap()), 1500)
    return () => window.clearTimeout(id)
  }, [revealed, draw, team])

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
          <SoundDirector />
          {/* One act on stage at a time: the garage and the grid meet in the dark, the race cuts in at the start. */}
          <Suspense fallback={<Waiting />}>
            {act === 0 && <Act1Garage />}
            {act === 1 && <Act2Grid />}
            {race && <RaceScene key={`${draw.seed}-${team}`} race={race} />}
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
        <div className={styles.overlay} data-idle={idle}>
          <RaceHud />
          <TimingTower />
          <Captions key={act} captions={captions} />
          <FilmTimeline slides={captions} />
          <Controls />
        </div>
        <EndCard />
        <Loader />
      </div>
    </>
  )
}
