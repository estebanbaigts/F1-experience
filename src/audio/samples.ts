/**
 * Real recordings the engines are built from: steady stretches of a V6 turbo hybrid Formula 1
 * car, cut into seamless loops (docs/01-research.md §12, CREDITS.md). Each loop is played faster
 * or slower to follow the revs of the car that owns it.
 */
export interface EngineLoop {
  readonly url: string
  /** Engine speed the loop is taken to have been recorded at, rpm. */
  readonly rpm: number
}

/**
 * Two cars recorded trackside at Monza in 2014 (Freesound #410894, CC0). The main line of the
 * first is at 433 Hz, of the second at 441 Hz: the second is set 1.8 % higher so that both
 * play the same note at the same revs.
 */
export const ENGINE_LOOPS: readonly EngineLoop[] = [
  { url: '/assets/audio/v6-monza-a.wav', rpm: 11800 },
  { url: '/assets/audio/v6-monza-b.wav', rpm: 12020 },
]

export interface Samples {
  readonly engines: readonly { buffer: AudioBuffer; rpm: number }[]
}

/** Downloads and decodes the recordings; resolves once every one of them is ready. */
export async function loadSamples(ctx: BaseAudioContext): Promise<Samples> {
  const engines = await Promise.all(
    ENGINE_LOOPS.map(async ({ url, rpm }) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${url}: ${response.status}`)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      return { buffer, rpm }
    }),
  )
  return { engines }
}

/** Playback rate of a loop recorded at `loopRpm` for an engine at `rpm`, heard with `doppler`. */
export const loopRate = (rpm: number, loopRpm: number, doppler: number): number => (rpm / loopRpm) * doppler
