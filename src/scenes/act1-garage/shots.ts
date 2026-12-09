import type { Shot } from '../../cameras/shots'
import { GARAGE } from './config'

/**
 * Act I camera: a slow travelling around the hero car (Mercedes W17 model, nose at +Z,
 * front axle z ≈ 1.61, rear axle z ≈ -1.78). Nose → front wheel → sidepod → over the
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
  { at: 1, position: [-6.5, 0.9, -1.0], target: [0, 0.4, 0.1], fov: 22 },
]

export interface Caption {
  readonly from: number
  readonly to: number
  readonly index: string
  readonly title: string
  readonly body: string
}

/** Facts from the 2026 regulations (sources: docs/01-research.md), one per shot. */
export const ACT1_CAPTIONS: readonly Caption[] = [
  {
    from: 0.1,
    to: 0.22,
    index: '01',
    title: 'Aileron avant',
    body: "Actif en 2026 : il s'ouvre en ligne droite pour réduire la traînée, puis se referme au freinage.",
  },
  {
    from: 0.25,
    to: 0.37,
    index: '02',
    title: 'Roues de 18 pouces',
    body: 'Pneus plus étroits : 280 mm à l’avant, 375 mm à l’arrière.',
  },
  {
    from: 0.4,
    to: 0.52,
    index: '03',
    title: 'Une voiture plus compacte',
    body: 'Empattement de 3 400 mm, largeur de 1 900 mm. Masse minimale : 768 kg.',
  },
  {
    from: 0.55,
    to: 0.67,
    index: '04',
    title: 'Le cockpit',
    body: 'Le halo protège la tête du pilote. Derrière lui, un V6 turbo dont près de la moitié de la puissance est électrique.',
  },
  {
    from: 0.7,
    to: 0.82,
    index: '05',
    title: 'Aileron arrière',
    body: 'Il s’ouvre lui aussi en ligne droite. Objectif annoncé par la FIA : −55 % de traînée par rapport à 2025.',
  },
  {
    from: 0.85,
    to: 0.95,
    index: '06',
    title: 'Prête',
    body: 'Les lumières du garage s’éteignent. La piste attend.',
  },
]
