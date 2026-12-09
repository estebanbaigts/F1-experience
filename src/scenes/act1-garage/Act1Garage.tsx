import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { uiStore } from '../../app/ui-store'
import { TeamCar } from '../../cars/TeamCar'
import { useReducedMotion } from '../../lib/useMediaQuery'
import { GARAGE } from './config'
import { GarageSet } from './GarageSet'
import { createLightRig, playIntro } from './intro'

const target = new Vector3(...GARAGE.camera.target)
const base = new Vector3(...GARAGE.camera.position)

export function Act1Garage() {
  const reducedMotion = useReducedMotion()
  const get = useThree((s) => s.get)
  const rig = useMemo(() => createLightRig(GARAGE.strips.length), [])

  useEffect(() => {
    const tl = playIntro(rig, reducedMotion, () => uiStore.set({ revealed: true }))
    return () => {
      tl.kill()
    }
  }, [rig, reducedMotion])

  useEffect(() => {
    const { camera } = get()
    if (camera instanceof PerspectiveCamera) {
      camera.fov = GARAGE.camera.fov
      camera.updateProjectionMatrix()
    }
  }, [get])

  // A slow, heavy breathing of the camera: the shot is alive even before the visitor scrolls.
  useFrame(({ clock, camera }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    camera.position.set(base.x + Math.sin(t * 0.13) * 0.18, base.y + Math.sin(t * 0.21) * 0.03, base.z + Math.cos(t * 0.11) * 0.12)
    camera.lookAt(target)
  })

  return (
    <>
      <GarageSet rig={rig} />
      <TeamCar teamId={GARAGE.heroTeam} />
    </>
  )
}
