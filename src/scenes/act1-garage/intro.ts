import gsap from 'gsap'

/** Mutable light levels driven by GSAP and read every frame by the scene. */
export interface LightRig {
  strips: number[]
  /** Reflections from the environment (0–1). */
  env: number
  /** Master level driven by the scroll: the garage goes dark at the end of the act. */
  master: number
}

export function createLightRig(stripCount: number): LightRig {
  return { strips: new Array<number>(stripCount).fill(0), env: 0, master: 1 }
}

function reset(rig: LightRig): void {
  rig.strips.fill(0)
  rig.env = 0
  rig.master = 1
}

/** The opening plays once per visit: coming back from a later act finds the garage lit. */
const intro = { played: false }

/**
 * Opening: darkness, then the studio strips strike one after another like fluorescent
 * tubes, revealing the car. Reduced motion replaces the flicker by a single fade.
 */
export function playIntro(rig: LightRig, reducedMotion: boolean, onReveal: () => void): gsap.core.Timeline {
  if (intro.played) {
    rig.strips.fill(1)
    rig.env = 1
    onReveal()
    return gsap.timeline()
  }
  intro.played = true
  reset(rig)
  const tl = gsap.timeline({ delay: reducedMotion ? 0 : 0.7 })
  if (reducedMotion) {
    tl.to(rig.strips, { endArray: rig.strips.map(() => 1), duration: 1.2, ease: 'power2.out' }, 0)
    tl.to(rig, { env: 1, duration: 1.2, ease: 'power2.out' }, 0)
    tl.call(onReveal, [], 0.4)
    return tl
  }
  rig.strips.forEach((_, i) => {
    const at = i * 0.55
    const strike = { v: 0 }
    const set = () => {
      rig.strips[i] = strike.v
    }
    // Fluorescent strike: two stutters, then full output.
    tl.to(strike, { v: 0.6, duration: 0.04, onUpdate: set }, at)
      .to(strike, { v: 0.05, duration: 0.08, onUpdate: set }, at + 0.05)
      .to(strike, { v: 0.85, duration: 0.03, onUpdate: set }, at + 0.2)
      .to(strike, { v: 0.2, duration: 0.06, onUpdate: set }, at + 0.25)
      .to(strike, { v: 1, duration: 0.5, ease: 'power2.out', onUpdate: set }, at + 0.34)
  })
  tl.to(rig, { env: 1, duration: 2.2, ease: 'power2.inOut' }, 0.3)
  tl.call(onReveal, [], 1.9)
  return tl
}
