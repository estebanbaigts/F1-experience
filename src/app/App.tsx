import { lazy, Suspense, useState } from 'react'
import { Fallback } from '../ui/Fallback'
import { hasWebGL2 } from './capabilities'

// The 3D experience (three.js, R3F, GSAP) lives in its own chunk so the shell paints instantly.
const Experience = lazy(() => import('./Experience'))

export function App() {
  const [webgl] = useState(hasWebGL2)
  if (!webgl) return <Fallback />
  return (
    <Suspense fallback={null}>
      <Experience />
    </Suspense>
  )
}
