import { useFrame } from '@react-three/fiber'
import { audioStore, playSoundFrame } from './audio'
import { soundFrameOf } from './sceneSound'

/** Hands the film's state to the soundscape every frame. Costs nothing while sound is off. */
export function SoundDirector() {
  useFrame(({ camera, clock }, delta) => {
    if (!audioStore.get().enabled) return
    playSoundFrame(soundFrameOf(camera, clock.elapsedTime, delta))
  })
  return null
}
