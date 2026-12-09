/** Aspect ratio the shots are framed for (16:9). */
export const REFERENCE_ASPECT = 16 / 9

/**
 * Vertical FOV that keeps the horizontal framing of a shot on narrower screens.
 * Cars are wide subjects: on a phone in portrait a fixed vertical FOV would crop them.
 */
export function fitFov(fov: number, aspect: number): number {
  if (aspect >= REFERENCE_ASPECT) return fov
  const halfH = Math.atan(Math.tan((fov * Math.PI) / 360) * REFERENCE_ASPECT)
  // Never wider than a 90° vertical lens: past that the image distorts more than it helps.
  return Math.min((Math.atan(Math.tan(halfH) / aspect) * 360) / Math.PI, 90)
}
