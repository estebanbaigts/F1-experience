import { createStore } from '../lib/store'
import { createMixer, type Mixer } from './mixer'
import { loadSamples } from './samples'
import { createSoundscape, type SoundFrame, type Soundscape } from './soundscape'

/**
 * The live sound: nothing is created, downloaded or played until the visitor switches sound on.
 * The engines are real recordings (two short loops fetched on that first switch); everything
 * else is synthesized in the browser (Web Audio).
 */
export const audioStore = createStore({
  /** The browser can play Web Audio. */
  supported: typeof window !== 'undefined' && typeof window.AudioContext === 'function',
  /** The visitor has switched sound on. */
  enabled: false,
})

/** Master level once switched on, and how fast it fades in and out (s). */
const LEVEL = 0.75
const FADE = 0.35

/** The soundscape is null until the recordings have arrived. */
let live: { ctx: AudioContext; mixer: Mixer; scape: Soundscape | null } | null = null
let voices = 8

/** How many cars can be heard at once: set from the quality tier. */
export function setVoiceCount(count: number): void {
  voices = count
}

/** Must be called from a click or a key press: browsers only start audio after a gesture. */
export function enableSound(): void {
  if (!audioStore.get().supported) return
  if (!live) {
    const ctx = new AudioContext({ latencyHint: 'interactive' })
    const mixer = createMixer(ctx)
    const session = { ctx, mixer, scape: null as Soundscape | null }
    live = session
    loadSamples(ctx).then(
      (samples) => {
        session.scape = createSoundscape(mixer, voices, samples)
      },
      (error: unknown) => {
        console.warn('Sound: the engine recordings could not be loaded', error)
      },
    )
  }
  const { ctx, mixer } = live
  void ctx.resume()
  mixer.master.gain.cancelScheduledValues(ctx.currentTime)
  mixer.master.gain.setTargetAtTime(LEVEL, ctx.currentTime, FADE / 3)
  audioStore.set({ enabled: true })
}

export function disableSound(): void {
  audioStore.set({ enabled: false })
  if (!live) return
  const { ctx, mixer } = live
  mixer.master.gain.cancelScheduledValues(ctx.currentTime)
  mixer.master.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4)
  // Once faded out, the context sleeps: no processing while sound is off.
  window.setTimeout(() => {
    if (!audioStore.get().enabled) void ctx.suspend()
  }, FADE * 1000 + 100)
}

export function toggleSound(): void {
  if (audioStore.get().enabled) disableSound()
  else enableSound()
}

/** Feeds the soundscape; does nothing while sound is off. */
export function playSoundFrame(frame: SoundFrame): void {
  if (!live?.scape || !audioStore.get().enabled || live.ctx.state !== 'running') return
  live.scape.update(frame)
}

// A hidden tab is silent; it picks up again when it comes back.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!live) return
    if (document.hidden) void live.ctx.suspend()
    else if (audioStore.get().enabled) void live.ctx.resume()
  })
}
