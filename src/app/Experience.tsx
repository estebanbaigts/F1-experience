import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import styles from './Experience.module.css'
import { degradeQuality, useQuality } from './quality-store'

export default function Experience() {
  const quality = useQuality()

  return (
    <div className={styles.stage}>
      <Canvas
        className={styles.canvas}
        dpr={[1, quality.maxDpr]}
        gl={{
          antialias: quality.antialias,
          powerPreference: 'high-performance',
          toneMapping: ACESFilmicToneMapping,
          outputColorSpace: SRGBColorSpace,
        }}
        camera={{ fov: 30, near: 0.1, far: 200, position: [6, 1.4, 6] }}
      >
        <color attach="background" args={['#050506']} />
        <PerformanceMonitor onDecline={degradeQuality} flipflops={2} />
      </Canvas>
    </div>
  )
}
