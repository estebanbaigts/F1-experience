import { createRandom, type Random } from '../lib/random'

/**
 * Sample data computed once when sound is switched on: noise colours for the engines, tyres,
 * wind and crowd, and impulse responses for the reverbs. Nothing is downloaded.
 */

/** Scales `data` so that its largest sample reaches `peak`. */
function normalize(data: Float32Array, peak = 0.9): Float32Array {
  let max = 0
  for (const s of data) max = Math.max(max, Math.abs(s))
  if (max > 0) for (let i = 0; i < data.length; i++) data[i] = (data[i]! / max) * peak
  return data
}

/**
 * Makes `length` samples that loop without a click: `source` holds `length + fade` samples and its
 * extra tail is crossfaded (equal power) into the start.
 */
function loopable(source: Float32Array, length: number, fade: number): Float32Array {
  const out = source.slice(0, length)
  for (let i = 0; i < fade; i++) {
    const w = (i / fade) * (Math.PI / 2)
    out[i] = source[i]! * Math.sin(w) + source[length + i]! * Math.cos(w)
  }
  return out
}

export type NoiseColour = 'white' | 'pink' | 'brown'

/** Looping noise of the given colour, normalized to a peak of 0.9. */
export function noise(colour: NoiseColour, length: number, seed: number): Float32Array {
  const random = createRandom(seed)
  const fade = Math.min(2048, Math.floor(length / 4))
  const raw = new Float32Array(length + fade)
  if (colour === 'white') {
    for (let i = 0; i < raw.length; i++) raw[i] = random() * 2 - 1
  } else if (colour === 'pink') {
    // Paul Kellet's economy filter: −3 dB per octave.
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < raw.length; i++) {
      const w = random() * 2 - 1
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      raw[i] = b0 + b1 + b2 + w * 0.1848
    }
  } else {
    // Leaky integration of white noise: −6 dB per octave, no drift.
    let last = 0
    for (let i = 0; i < raw.length; i++) {
      last = (last + 0.02 * (random() * 2 - 1)) / 1.02
      raw[i] = last
    }
  }
  return normalize(loopable(raw, length, fade))
}

export interface RoomSpec {
  /** Length of the response, seconds. */
  readonly duration: number
  /** Time for the tail to fall by 60 dB, seconds. */
  readonly rt60: number
  /** Silence before the first reflection, seconds. */
  readonly predelay: number
  /** Distinct early reflections: delay (s) and level (0–1), e.g. a pit wall or a grandstand. */
  readonly early: readonly (readonly [number, number])[]
  /** How fast high frequencies die compared with the rest (0 = bright room, 1 = very dull). */
  readonly damping: number
}

/** Stereo impulse response of a room, normalized to unit energy per channel. */
export function impulseResponse(sampleRate: number, room: RoomSpec, seed: number): [Float32Array, Float32Array] {
  const length = Math.max(1, Math.round(room.duration * sampleRate))
  const channels: [Float32Array, Float32Array] = [new Float32Array(length), new Float32Array(length)]
  const decay = Math.log(1000) / room.rt60
  channels.forEach((data, c) => {
    const random: Random = createRandom(seed * 2 + c)
    let low = 0
    const start = Math.round(room.predelay * sampleRate)
    for (let i = start; i < length; i++) {
      const t = (i - start) / sampleRate
      // A one-pole lowpass closing over time: the tail darkens as it fades.
      const k = Math.min(0.95, 0.05 + room.damping * (t / room.rt60) * 0.9)
      low = low * k + (random() * 2 - 1) * (1 - k)
      data[i] = low * Math.exp(-decay * t)
    }
    for (const [delay, level] of room.early) {
      // Each channel hears a reflection slightly differently: a little width.
      const at = Math.round((delay + (c === 0 ? 0 : 0.0013)) * sampleRate)
      if (at < length) data[at] = data[at]! + level * (c === 0 ? 1 : -0.85)
    }
    let energy = 0
    for (const s of data) energy += s * s
    const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0
    for (let i = 0; i < length; i++) data[i] = data[i]! * scale
  })
  return channels
}

/** The pit garage: a concrete box with a high ceiling and a shutter open on the pit lane. */
export const GARAGE_ROOM: RoomSpec = {
  duration: 1.6,
  rt60: 1.1,
  predelay: 0.008,
  early: [
    [0.011, 0.5],
    [0.019, 0.35],
    [0.031, 0.25],
  ],
  damping: 0.7,
}

/** Out on the circuit: open air, with the pit wall and the grandstands sending a few echoes back. */
export const TRACK_SPACE: RoomSpec = {
  duration: 2.2,
  rt60: 1.4,
  predelay: 0.02,
  early: [
    [0.045, 0.45],
    [0.11, 0.3],
    [0.23, 0.18],
  ],
  damping: 0.9,
}
