import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { uiStore } from '../../app/ui-store'
import { fitFov } from '../../cameras/lens'
import { CameraPath, createPose } from '../../cameras/shots'
import { TeamCar } from '../../cars/TeamCar'
import { directorFrame, directorStore, locateAct } from '../../director/director'
import { useReducedMotion } from '../../lib/useMediaQuery'
import { GARAGE } from './config'
import { GarageSet } from './GarageSet'
import { createLightRig, playIntro } from './intro'
import { ACT1_CAPTIONS, ACT1_SHOTS } from './shots'

const path = new CameraPath(ACT1_SHOTS)
const pose = createPose()
/** Light levels, mutated every frame by GSAP and the scroll (outside React, like the director). */
const rig = createLightRig(GARAGE.strips.length)

export function Act1Garage() {
  const reducedMotion = useReducedMotion()
  const get = useThree((s) => s.get)

  useEffect(() => {
    const tl = playIntro(rig, reducedMotion, () => uiStore.set({ revealed: true }))
    return () => {
      tl.kill()
    }
  }, [reducedMotion])

  useEffect(
    () => () => {
      // Leaving the act: the next scene owns the camera lens.
      const { camera } = get()
      if (camera instanceof PerspectiveCamera) camera.fov = GARAGE.camera.fov
    },
    [get],
  )

  useFrame(({ clock, camera }) => {
    const { local } = locateAct(directorFrame.progress)
    path.sample(local, pose)

    // Handheld drift on top of the dolly move: barely visible, but the frame breathes.
    const t = reducedMotion ? 0 : clock.elapsedTime
    camera.position.set(
      pose.position.x + Math.sin(t * 0.13) * 0.06,
      pose.position.y + Math.sin(t * 0.21) * 0.015,
      pose.position.z + Math.cos(t * 0.11) * 0.05,
    )
    camera.lookAt(pose.target)
    if (camera instanceof PerspectiveCamera) {
      const fov = fitFov(pose.fov, camera.aspect)
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }

    rig.master = 1 - MathUtils.smoothstep(local, 0.9, 1)
    directorStore.set({ caption: ACT1_CAPTIONS.findIndex((c) => local >= c.from && local <= c.to) })
  })

  return (
    <>
      <GarageSet rig={rig} />
      <TeamCar teamId={GARAGE.heroTeam} />
    </>
  )
}
