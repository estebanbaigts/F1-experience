import type { Mixer } from '../mixer'
import type { Random } from '../../lib/random'

/**
 * Someone talking at the back of the garage, too far away to make out: a voice source shaped by
 * vowel formants, syllable by syllable, in phrases with pauses. Mixed low and wet, it reads as
 * the team's chatter, not as words.
 */
export interface Talker {
  /** Schedules the syllables due before `until`. Call every frame while the garage is heard. */
  update(time: number, until: number): void
  disconnect(): void
}

/** First three formants of a few vowels (Hz), for an adult voice. */
const VOWELS: readonly (readonly [number, number, number])[] = [
  [730, 1090, 2440],
  [530, 1840, 2480],
  [300, 2200, 2950],
  [570, 840, 2410],
  [320, 900, 2250],
  [500, 1400, 2450],
  [660, 1700, 2400],
]

export function createTalker(mixer: Mixer, bus: AudioNode, send: AudioNode, random: Random, pitch: number, pan: number): Talker {
  const { ctx } = mixer
  const source = ctx.createOscillator()
  source.type = 'sawtooth'
  source.frequency.value = pitch
  // A little breath: the glottal buzz is never a clean sawtooth.
  const breath = ctx.createBufferSource()
  breath.buffer = mixer.noise.pink
  breath.loop = true
  const breathLevel = ctx.createGain()
  breathLevel.gain.value = 0.25
  breath.connect(breathLevel)

  const mouth = ctx.createGain()
  mouth.gain.value = 0
  const formants = [0, 1, 2].map((i) => {
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = [6, 9, 11][i]!
    const level = ctx.createGain()
    level.gain.value = [1, 0.55, 0.3][i]!
    source.connect(f)
    breathLevel.connect(f)
    f.connect(level).connect(mouth)
    return f
  })
  const room = ctx.createBiquadFilter()
  room.type = 'lowpass'
  room.frequency.value = 2400
  const panner = ctx.createStereoPanner()
  panner.pan.value = pan
  const out = ctx.createGain()
  out.gain.value = 0.9
  mouth.connect(room).connect(panner).connect(out).connect(bus)
  const wet = ctx.createGain()
  wet.gain.value = 1.4
  out.connect(wet).connect(send)

  source.start()
  breath.start(0, random() * 4)

  let next = ctx.currentTime + random() * 3
  let left = 0

  function syllable(at: number): number {
    const length = 0.09 + random() * 0.15
    const vowel = VOWELS[Math.floor(random() * VOWELS.length)]!
    formants.forEach((f, i) => f.frequency.setTargetAtTime(vowel[i]! * (0.95 + random() * 0.1), at, 0.025))
    // Intonation: pitch wanders, and falls towards the end of a phrase.
    const contour = pitch * (1 + (random() - 0.5) * 0.18) * (left <= 1 ? 0.88 : 1)
    source.frequency.setTargetAtTime(contour, at, 0.05)
    const level = 0.2 + random() * 0.12
    mouth.gain.setTargetAtTime(level, at, 0.02)
    mouth.gain.setTargetAtTime(0, at + length, 0.025)
    return length + 0.02 + random() * 0.05
  }

  return {
    update(time, until) {
      if (next < time) next = time
      while (next < until) {
        if (left <= 0) {
          // A new phrase after a pause.
          left = 3 + Math.floor(random() * 11)
          next += 0.6 + random() * 2.8
          continue
        }
        next += syllable(next)
        left--
      }
    },
    disconnect() {
      source.stop()
      breath.stop()
      out.disconnect()
    },
  }
}
