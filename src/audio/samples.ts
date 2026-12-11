import { asset } from '../lib/asset'

/**
 * Real recordings the engines are built from: steady stretches of a V6 turbo hybrid Formula 1
 * car, cut into seamless loops (docs/01-research.md §12, CREDITS.md). Each loop is played faster
 * or slower to follow the revs of the car that owns it.
 */
export interface EngineLoop {
  readonly url: string
  /** Frequency of the loop's main line, Hz, measured on the recording. */
  readonly line: number
}

/** A four-stroke V6 fires three times per revolution: its main line, in Hz, is rpm × 3 ÷ 60. */
const FIRINGS_PER_REV = 3

/** Engine speed at which a loop plays at its recorded pitch: the revs its main line stands for. */
export const loopRpm = (line: number): number => (line * 60) / FIRINGS_PER_REV

/**
 * Two cars recorded trackside at Monza in 2014 (Freesound #410894, CC0). The main line of the
 * first is at 433 Hz, of the second at 441 Hz: both stand for the same firing frequency, so
 * that the two play the same note at the same revs (600 Hz at 12,000 rpm).
 */
export const ENGINE_LOOPS: readonly EngineLoop[] = [
  { url: asset('assets/audio/v6-monza-a.wav'), line: 433 },
  { url: asset('assets/audio/v6-monza-b.wav'), line: 441 },
]

export interface Samples {
  readonly engines: readonly { buffer: AudioBuffer; rpm: number }[]
}

/** Downloads and decodes the recordings; resolves once every one of them is ready. */
export async function loadSamples(ctx: BaseAudioContext): Promise<Samples> {
  const engines = await Promise.all(
    ENGINE_LOOPS.map(async ({ url, line }) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${url}: ${response.status}`)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      return { buffer, rpm: loopRpm(line) }
    }),
  )
  return { engines }
}

/** Playback rate of a loop recorded at `loopRpm` for an engine at `rpm`, heard with `doppler`. */
export const loopRate = (rpm: number, loopRpm: number, doppler: number): number => (rpm / loopRpm) * doppler
