import { glide, noiseSource, type Mixer } from '../mixer'
import type { Random } from '../../lib/random'

/**
 * Out on the circuit: the crowd in the grandstands, the air in the Ardennes forest, and the wind
 * on the camera when it travels with the cars.
 */
export interface Outdoor {
  /**
   * `crowd`: how many people are within earshot (0–1). `wind`: speed of the camera, m/s.
   */
  update(time: number, crowd: number, wind: number): void
  /** The crowd rises: the start, a pass, the chequered flag. */
  cheer(time: number, amount: number): void
  disconnect(): void
}

export function createOutdoor(mixer: Mixer, bus: AudioNode, random: Random): Outdoor {
  const { ctx } = mixer
  const send = mixer.trackSend

  // Crowd: a broad murmur and its low rumble, breathing slowly.
  const crowd = noiseSource(mixer, 'pink', random())
  const crowdBand = ctx.createBiquadFilter()
  crowdBand.type = 'bandpass'
  crowdBand.frequency.value = 950
  crowdBand.Q.value = 0.45
  const crowdLevel = ctx.createGain()
  crowdLevel.gain.value = 0
  crowd.connect(crowdBand).connect(crowdLevel).connect(bus)
  const crowdWet = ctx.createGain()
  crowdWet.gain.value = 0.5
  crowdLevel.connect(crowdWet).connect(send)

  // The cheer: brighter, swelling over a second or two.
  const cheer = noiseSource(mixer, 'pink', random())
  const cheerBand = ctx.createBiquadFilter()
  cheerBand.type = 'bandpass'
  cheerBand.frequency.value = 1500
  cheerBand.Q.value = 0.6
  const cheerLevel = ctx.createGain()
  cheerLevel.gain.value = 0
  cheer.connect(cheerBand).connect(cheerLevel).connect(bus)
  cheerLevel.connect(crowdWet)

  // Air in the trees.
  const air = noiseSource(mixer, 'pink', random())
  const airHigh = ctx.createBiquadFilter()
  airHigh.type = 'highpass'
  airHigh.frequency.value = 1400
  const airLow = ctx.createBiquadFilter()
  airLow.type = 'lowpass'
  airLow.frequency.value = 6000
  const airLevel = ctx.createGain()
  airLevel.gain.value = 0.02
  air.connect(airHigh).connect(airLow).connect(airLevel).connect(bus)

  // Wind on a moving camera: a low roar that rises with speed and flutters.
  const wind = noiseSource(mixer, 'brown', random())
  const windBand = ctx.createBiquadFilter()
  windBand.type = 'bandpass'
  windBand.Q.value = 0.7
  windBand.frequency.value = 300
  const windLevel = ctx.createGain()
  windLevel.gain.value = 0
  wind.connect(windBand).connect(windLevel).connect(bus)

  let swell = 0.5
  let gust = 0.5

  return {
    update(time, crowdAmount, windSpeed) {
      // Slow random walks: the crowd and the trees never sit still.
      swell = Math.min(Math.max(swell + (random() - 0.5) * 0.04, 0.2), 1)
      gust = Math.min(Math.max(gust + (random() - 0.5) * 0.08, 0), 1)
      glide(crowdLevel.gain, crowdAmount * (0.1 + 0.05 * swell), time, 0.4)
      glide(airLevel.gain, 0.012 + 0.012 * gust, time, 0.5)
      const w = Math.min(windSpeed / 90, 1.1)
      glide(windBand.frequency, 320 + 900 * w, time, 0.15)
      glide(windLevel.gain, 0.16 * w * w * (0.8 + 0.4 * gust), time, 0.08)
    },
    cheer(time, amount) {
      cheerLevel.gain.cancelScheduledValues(time)
      cheerLevel.gain.setTargetAtTime(0.16 * amount, time, 0.5)
      cheerLevel.gain.setTargetAtTime(0, time + 2.5, 1.4)
    },
    disconnect() {
      for (const src of [crowd, cheer, air, wind]) src.stop()
      for (const n of [crowdLevel, cheerLevel, airLevel, windLevel, crowdWet]) n.disconnect()
    },
  }
}
