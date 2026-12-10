/**
 * Per-frame state of Act II, mutated outside React by the act's frame loop and read by its
 * components (like the director's frame values).
 */
export const stage = {
  /** Overall light level: 0 in the black left by Act I, 1 once the act has opened. */
  fade: 0,
  /** Seconds since the lights went out, or −1 while the cars wait on the grid. */
  launch: -1,
}
