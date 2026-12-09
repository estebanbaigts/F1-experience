/** Act I — The Garage. Tunables kept apart from the scene code. */
export const GARAGE = {
  /** Silver and black under cold light: the most "Nocturne" of the available models. */
  heroTeam: 'mercedes',
  /** Overhead light strips, as in an automotive photo studio. Positions in metres. */
  strips: [
    { x: 0, z: 0.4, length: 6.4, width: 0.32 },
    { x: -1.7, z: 0.2, length: 5.6, width: 0.18 },
    { x: 1.7, z: 0.2, length: 5.6, width: 0.18 },
  ],
  stripHeight: 3.4,
  /** Opening shot: low three-quarter front, long lens. */
  camera: { position: [6.4, 1.25, 8.6] as const, target: [-1.0, 0.05, 0.2] as const, fov: 24 },
  fog: { color: '#050506', near: 9, far: 26 },
} as const
