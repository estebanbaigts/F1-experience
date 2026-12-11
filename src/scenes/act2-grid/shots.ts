import type { Shot } from '../../cameras/shots'
import type { Caption } from '../../director/director'
import { L } from '../../i18n/lang'

/**
 * Act II camera. Cars park with their origin between the axles, nose towards +Z.
 * P1 at (−4.9, −25.0), P2 at (1.9, −33.6), P4 at (1.0, −49.4).
 * From the dark: a high wide shot over the grid, down along the right-hand column, close on the
 * P2 car, a long lens up the grid from ahead of the pole, then the pole driver's view of the
 * gantry while the lights come on and go out. The flyover runs on its own; the visitor switches
 * the lights on and calls lights out (procedure.ts).
 */
export const ACT2_SHOTS: readonly Shot[] = [
  { at: 0, position: [7, 15, -122], target: [-2, 0.5, -38], fov: 30 },
  { at: 0.14, position: [10, 6.5, -96], target: [-2.5, 0.2, -52], fov: 28 },
  { at: 0.29, position: [5.6, 0.8, -74], target: [0.8, 0.1, -40], fov: 22 },
  { at: 0.44, position: [4.3, 0.95, -38], target: [1.9, 0.05, -33.8], fov: 30 },
  { at: 0.565, position: [-1.4, 0.45, -10], target: [-1.8, -0.5, -52], fov: 22 },
  { at: 0.66, position: [-4.6, 1.35, -34.5], target: [-1.2, 3.4, -0.4], fov: 26 },
  { at: 0.8, position: [-4.7, 1.3, -32.5], target: [-0.6, 3.9, -0.4], fov: 22 },
  { at: 0.9, position: [-11, 3.1, -46], target: [-2, 1.6, -12], fov: 26 },
  { at: 1, position: [-11.3, 3.3, -44], target: [-1.6, 1.8, -8], fov: 26 },
]

/** Facts from the 2026 season and regulations (sources: docs/01-research.md), one per shot. */
export const ACT2_CAPTIONS: readonly Caption[] = [
  {
    from: 0.08,
    to: 0.2,
    index: '01',
    title: L('Spa-Francorchamps'),
    body: L('7.004 km: the longest track on the calendar.', '7,004 km : le plus long circuit du calendrier.'),
  },
  {
    from: 0.38,
    to: 0.5,
    index: '02',
    title: L('350 kW electric', '350 kW électriques'),
    body: L('Almost as much as the V6.', 'Presque autant que le V6.'),
  },
  {
    from: 0.62,
    to: 0.82,
    index: '03',
    title: L('Five red lights', 'Cinq feux rouges'),
    body: L(''),
  },
  {
    from: 0.84,
    to: 0.92,
    index: '04',
    title: L('Lights out'),
    body: L('You choose the moment.', 'C’est vous qui choisissez le moment.'),
  },
]
