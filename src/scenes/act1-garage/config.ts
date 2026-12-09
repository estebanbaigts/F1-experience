/** Act I — The Garage. Tunables kept apart from the scene code. */
export const GARAGE = {
  /** Silver and black under cold light: the most "Nocturne" of the available models. */
  heroTeam: 'mercedes',
  /** Overhead light strips above the car, hung from the garage rails. Positions in metres. */
  strips: [
    { x: 0, z: 0.4, length: 6.4, width: 0.32 },
    { x: -1.7, z: 0.2, length: 5.6, width: 0.18 },
    { x: 1.7, z: 0.2, length: 5.6, width: 0.18 },
  ],
  stripHeight: 3.9,
  /** Ceiling panels lighting the rest of the garage (dimmer than the strips above the car). */
  ceilingPanels: [
    { x: -4.6, z: -5.6 },
    { x: 4.6, z: -5.6 },
    { x: -4.6, z: -0.6 },
    { x: 4.6, z: -0.6 },
    { x: -4.6, z: 4.2 },
    { x: 4.6, z: 4.2 },
    { x: 0, z: -6.4 },
  ],
  /** Opening shot: low three-quarter front, long lens. */
  camera: { position: [6.4, 1.25, 8.6] as const, target: [-1.0, 0.05, 0.2] as const, fov: 24 },
  /** Pushed back far enough to keep the back wall and its screens readable from the pit lane. */
  fog: { color: '#050506', near: 14, far: 42 },
} as const
