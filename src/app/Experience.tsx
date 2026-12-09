import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { SRGBColorSpace } from 'three'
import { PostFX } from '../fx/PostFX'
import { Act1Garage } from '../scenes/act1-garage/Act1Garage'
import { Loader } from '../ui/Loader'
import { TitleCard } from '../ui/TitleCard'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'

export default function Experience() {
  const quality = useQuality()

  return (
    <div className={styles.stage}>
      <Canvas
        className={styles.canvas}
        dpr={[1, quality.maxDpr]}
        gl={{ antialias: false, powerPreference: 'high-performance', outputColorSpace: SRGBColorSpace }}
        camera={{ fov: 24, near: 0.1, far: 200, position: [6, 1.4, 6] }}
      >
        <color attach="background" args={['#050506']} />
        <Suspense fallback={null}>
          <Act1Garage />
          <PostFX />
        </Suspense>
        <PerformanceMonitor onDecline={degradeQuality} flipflops={2} />
      </Canvas>
      <TitleCard />
      <Loader />
    </div>
  )
}
