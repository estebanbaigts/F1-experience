import type { Shot } from '../../cameras/shots'
import type { Caption } from '../../director/director'
import { L } from '../../i18n/lang'
import { GARAGE } from './config'

/**
 * Act I camera: a slow travelling around the visitor's car (the four models share one frame:
 * nose at +Z, front axle z ≈ 1.61, rear axle z ≈ -1.78). Nose → front wheel → sidepod → over the
 * cockpit → rear wing → diffuser → wide shot in the dark.
 */
export const ACT1_SHOTS: readonly Shot[] = [
  { at: 0, position: GARAGE.camera.position, target: GARAGE.camera.target, fov: GARAGE.camera.fov },
  { at: 0.16, position: [2.3, 0.4, 5.1], target: [0, 0.12, 2.6], fov: 30 },
  { at: 0.3, position: [2.5, 0.42, 2.3], target: [0.75, 0.33, 1.6], fov: 30 },
  { at: 0.45, position: [2.6, 0.5, -0.1], target: [0.4, 0.42, 0.1], fov: 32 },
  { at: 0.6, position: [1.2, 2.1, 0.9], target: [0, 0.78, -0.1], fov: 32 },
  { at: 0.75, position: [-1.9, 1.35, -4.6], target: [0, 0.85, -2.3], fov: 30 },
  { at: 0.88, position: [-2.6, 0.3, -3.2], target: [-0.6, 0.3, -1.8], fov: 30 },
  { at: 1, position: [-5.9, 2.25, -1.2], target: [0, 0.3, 0.1], fov: 22 },
]

/** Facts from the 2026 regulations (sources: docs/01-research.md), one per shot. */
export const ACT1_CAPTIONS: readonly Caption[] = [
  {
    from: 0.1,
    to: 0.22,
    index: '01',
    title: L('Front wing', 'Aileron avant'),
    body: L('Opens on the straights, closes under braking.', 'S’ouvre en ligne droite, se referme au freinage.'),
  },
  {
    from: 0.25,
    to: 0.37,
    index: '02',
    title: L('18-inch wheels', 'Roues de 18 pouces'),
    body: L('Narrower tyres: 280 mm at the front, 375 mm at the rear.', 'Pneus plus étroits : 280 mm devant, 375 mm derrière.'),
  },
  {
    from: 0.4,
    to: 0.52,
    index: '03',
    title: L('A more compact car', 'Une voiture plus compacte'),
    body: L('3.40 m wheelbase, 1.90 m wide, 768 kg.', '3,40 m d’empattement, 1,90 m de large, 768 kg.'),
  },
  {
    from: 0.55,
    to: 0.67,
    index: '04',
    title: L('The cockpit', 'Le cockpit'),
    body: L('Behind the driver, almost half the power is electric.', 'Derrière le pilote, près de la moitié de la puissance est électrique.'),
  },
  {
    from: 0.7,
    to: 0.82,
    index: '05',
    title: L('Rear wing', 'Aileron arrière'),
    body: L('Opens on the straights too: −55 % drag targeted.', 'S’ouvre aussi en ligne droite : −55 % de traînée visés.'),
  },
  {
    from: 0.85,
    to: 0.95,
    index: '06',
    title: L('Ready', 'Prête'),
    body: L(''),
  },
]

/** A point of interest on the car: a marker the visitor clicks to see that part (its caption). */
export interface Spot {
  /** Index in ACT1_CAPTIONS. */
  readonly caption: number
  /** Where the marker sits on the car, metres (car at the origin, nose at +Z). */
  readonly point: readonly [number, number, number]
  /** Which way the part faces: the marker fades out when the camera sees it from behind. */
  readonly normal: readonly [number, number, number]
}

export const ACT1_SPOTS: readonly Spot[] = [
  { caption: 0, point: [0.62, 0.16, 2.72], normal: [0.3, 0.5, 0.8] },
  { caption: 1, point: [0.92, 0.36, 1.61], normal: [1, 0.2, 0] },
  { caption: 2, point: [0.52, 0.5, 0.05], normal: [1, 0.4, 0] },
  { caption: 3, point: [0, 0.98, 0.1], normal: [0, 1, 0.2] },
  { caption: 4, point: [0, 0.98, -2.38], normal: [0, 0.6, -1] },
]
