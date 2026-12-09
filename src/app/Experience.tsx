import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { SRGBColorSpace } from 'three'
import { DirectorFrame } from '../director/DirectorFrame'
import { ScrollDriver } from '../director/ScrollDriver'
import { PostFX } from '../fx/PostFX'
import { Act1Garage } from '../scenes/act1-garage/Act1Garage'
import { ACT1_CAPTIONS } from '../scenes/act1-garage/shots'
import { Captions } from '../ui/Captions'
import { EndCard } from '../ui/EndCard'
import { RaceHud } from '../ui/hud/RaceHud'
import { Loader } from '../ui/Loader'
import { ProgressRail } from '../ui/ProgressRail'
import { TitleCard } from '../ui/TitleCard'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'

export default function Experience() {
  const quality = useQuality()

  return (
    <>
      <div className={styles.stage}>
        <Canvas
          className={styles.canvas}
          dpr={[1, quality.maxDpr]}
          gl={{ antialias: false, powerPreference: 'high-performance', outputColorSpace: SRGBColorSpace }}
          camera={{ fov: 24, near: 0.1, far: 200, position: [6, 1.4, 6] }}
        >
          <color attach="background" args={['#050506']} />
          <DirectorFrame />
          <Suspense fallback={null}>
            <Act1Garage />
            <PostFX />
          </Suspense>
          <PerformanceMonitor onDecline={degradeQuality} flipflops={2} />
        </Canvas>
        <TitleCard />
        <RaceHud />
        <Captions captions={ACT1_CAPTIONS} />
        <ProgressRail />
        <EndCard />
        <Loader />
      </div>
      <ScrollDriver />
    </>
  )
}
