import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { useReducedMotion } from '../lib/useMediaQuery'
import { debugCamera } from './debugCamera'
import { fitFov } from './lens'
import { createPose, type CameraPath } from './shots'

const pose = createPose()

/**
 * Drives the camera along `path`, at the point `progress()` (0–1) read every frame.
 * `handheld` scales a slow drift added on top of the dolly move (0 = locked tripod).
 */
export function useCameraPath(path: CameraPath, progress: () => number, handheld = 1): void {
  const reducedMotion = useReducedMotion()

  useFrame(({ clock, camera }) => {
    path.sample(progress(), pose)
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
