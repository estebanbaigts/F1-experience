import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { uiStore } from '../../app/ui-store'
import { CameraPath } from '../../cameras/shots'
import { useCameraPath } from '../../cameras/useCameraPath'
import { TeamCar } from '../../cars/TeamCar'
import { getTeam } from '../../data/teams'
import { actLocal, captionAt, directorFrame, directorStore } from '../../director/director'
import { useReducedMotion } from '../../lib/useMediaQuery'
import { Ambience } from './box/Ambience'
import { PitBox } from './box/PitBox'
import { GARAGE } from './config'
import { Crew } from './crew/Crew'
import { GarageSet } from './GarageSet'
import { createLightRig, playIntro } from './intro'
import { ACT1_CAPTIONS, ACT1_SHOTS } from './shots'

/** Index of this act in the film (ACTS). */
const ACT = 0
const path = new CameraPath(ACT1_SHOTS)
const hero = getTeam(GARAGE.heroTeam)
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

  // Dolly move along the shots, with a barely visible handheld drift: the frame breathes.
  useCameraPath(path, ACT)

  useFrame(() => {
    const local = actLocal(ACT, directorFrame.progress)
    rig.master = 1 - MathUtils.smoothstep(local, 0.9, 1)
    directorStore.set({ caption: captionAt(ACT1_CAPTIONS, local) })
  })

  return (
    <>
      <GarageSet rig={rig} />
      <PitBox accent={hero.livery.accent} rig={rig} />
      <Ambience accent={hero.livery.accent} rig={rig} />
      <Crew accent={hero.livery.accent} />
      <TeamCar teamId={GARAGE.heroTeam} />
    </>
  )
}
