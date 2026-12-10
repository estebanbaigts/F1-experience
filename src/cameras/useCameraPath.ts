import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { actLocal, directorFrame } from '../director/director'
import { useReducedMotion } from '../lib/useMediaQuery'
import { debugCamera } from './debugCamera'
import { fitFov } from './lens'
import { createPose, type CameraPath } from './shots'

const pose = createPose()

/**
 * Drives the camera along the path of act number `act` from the film progress.
 * `handheld` scales a slow drift added on top of the dolly move (0 = locked tripod).
 */
export function useCameraPath(path: CameraPath, act: number, handheld = 1): void {
  const reducedMotion = useReducedMotion()

  useFrame(({ clock, camera }) => {
    // The act's own progress, clamped: on the frame where the film crosses into the next act,
    // before React swaps the scenes, this act keeps its last shot instead of jumping back.
    path.sample(actLocal(act, directorFrame.progress), pose)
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
