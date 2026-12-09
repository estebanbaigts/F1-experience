import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { directorFrame, locateAct } from '../director/director'
import { useReducedMotion } from '../lib/useMediaQuery'
import { debugCamera } from './debugCamera'
import { fitFov } from './lens'
import { createPose, type CameraPath } from './shots'

const pose = createPose()

/**
 * Drives the camera along an act's path from the film progress.
 * `handheld` scales a slow drift added on top of the dolly move (0 = locked tripod).
 */
export function useCameraPath(path: CameraPath, handheld = 1): void {
  const reducedMotion = useReducedMotion()

  useFrame(({ clock, camera }) => {
    const { local } = locateAct(directorFrame.progress)
    path.sample(local, pose)
    if (debugCamera) {
      pose.position.set(...debugCamera.position)
      pose.target.set(...debugCamera.target)
      pose.fov = debugCamera.fov
    }

    const t = reducedMotion ? 0 : clock.elapsedTime
    const a = reducedMotion ? 0 : handheld
    camera.position.set(
      pose.position.x + Math.sin(t * 0.13) * 0.06 * a,
      pose.position.y + Math.sin(t * 0.21) * 0.015 * a,
      pose.position.z + Math.cos(t * 0.11) * 0.05 * a,
    )
    camera.lookAt(pose.target)

    if (camera instanceof PerspectiveCamera) {
      const fov = fitFov(pose.fov, camera.aspect)
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    }
  })
}
