/** Aspect ratio the shots are framed for (16:9). */
export const REFERENCE_ASPECT = 16 / 9

/**
 * Share of the 16:9 horizontal framing still shown on a phone held upright. Keeping all of it
 * would make the car a small band in the middle of the screen: past a square screen, the sides
 * are progressively cropped instead.
 */
export const PORTRAIT_COVERAGE = 0.6
const TALL_ASPECT = 0.45

/**
 * Vertical FOV for a shot framed at 16:9, on a screen of the given aspect.
 * Down to a square screen the horizontal framing is kept (cars are wide subjects); in portrait
 * the framing tightens towards `PORTRAIT_COVERAGE`.
 */
export function fitFov(fov: number, aspect: number): number {
  if (aspect >= REFERENCE_ASPECT) return fov
  const t = Math.min(1, Math.max(0, (aspect - TALL_ASPECT) / (1 - TALL_ASPECT)))
  const coverage = PORTRAIT_COVERAGE + (1 - PORTRAIT_COVERAGE) * t
  const halfWidth = Math.tan((fov * Math.PI) / 360) * REFERENCE_ASPECT * coverage
  // Never wider than a 90° vertical lens: past that the image distorts more than it helps.
  return Math.min((Math.atan(halfWidth / aspect) * 360) / Math.PI, 90)
}
