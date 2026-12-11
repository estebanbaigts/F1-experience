import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { useQuality } from '../app/quality-store'
import { useReducedMotion } from '../lib/useMediaQuery'

/** One merged effect pass: bloom on true light sources only, filmic tone mapping, vignette, light grain. */
export function PostFX() {
  const quality = useQuality()
  const reducedMotion = useReducedMotion()
  const grain = quality.filmGrain && !reducedMotion

  return (
    <EffectComposer multisampling={quality.antialias ? 4 : 0}>
      {quality.bloom ? <Bloom mipmapBlur luminanceThreshold={1} intensity={0.55} radius={0.7} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.34} darkness={0.55} />
      {grain ? <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.045} /> : <></>}
    </EffectComposer>
  )
}
