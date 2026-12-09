import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useState } from 'react'
import { SRGBColorSpace } from 'three'
import { DirectorFrame } from '../director/DirectorFrame'
import { ScrollDriver } from '../director/ScrollDriver'
import { PostFX } from '../fx/PostFX'
import { Act1Garage } from '../scenes/act1-garage/Act1Garage'
import { ACT1_CAPTIONS } from '../scenes/act1-garage/shots'
import { Captions } from '../ui/Captions'
import { EndCard } from '../ui/EndCard'
import { FilmTimeline } from '../ui/FilmTimeline'
import { RaceHud } from '../ui/hud/RaceHud'
import { Loader } from '../ui/Loader'
import { TitleCard } from '../ui/TitleCard'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'

/** DPR steps between 1 and the tier's maximum, as the frame rate allows. */
const DPR_STEPS = 4

export default function Experience() {
  const quality = useQuality()
  // Sharpness first: start at the tier's full pixel ratio, step down only if frames drop.
  const [dprFactor, setDprFactor] = useState(1)
  const dpr = 1 + (quality.maxDpr - 1) * dprFactor

  return (
    <>
      <div className={styles.stage}>
        <Canvas
          className={styles.canvas}
          dpr={[1, dpr]}
          gl={{ antialias: false, powerPreference: 'high-performance', outputColorSpace: SRGBColorSpace }}
          camera={{ fov: 24, near: 0.1, far: 200, position: [6, 1.4, 6] }}
        >
          <color attach="background" args={['#050506']} />
          <DirectorFrame />
          <Suspense fallback={null}>
            <Act1Garage />
            <PostFX />
          </Suspense>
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
        <Captions captions={ACT1_CAPTIONS} />
        <FilmTimeline slides={ACT1_CAPTIONS} />
        <EndCard />
        <Loader />
      </div>
      <ScrollDriver />
    </>
  )
}
