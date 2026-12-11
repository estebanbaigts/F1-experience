import { timedCaptions, type RaceAct } from '../raceAct'
import type { CarPlan, Scenario } from '../sim'
import { GRID_START } from './grid-start'

/**
 * Lap 1: the standing start, the run to La Source and the hairpin. The Mercedes on pole keeps
 * the inside; the Red Bull launches better, draws alongside on the outside, runs out of room on
 * the exit and tucks in behind. The pack funnels in behind them.
 */
const [p1, p2, p3, p4, p5, p6, p7, p8] = GRID_START as [
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
  (typeof GRID_START)[number],
]

const standing = (start: (typeof GRID_START)[number], reaction: number, rest: Omit<CarPlan, 'team' | 'u' | 'd' | 'v'>): CarPlan => ({
  team: start.team,
  u: start.u,
  d: start.d,
  v: 0,
  reaction,
  ...rest,
})

export const ACT3_SCENARIO: Scenario = {
  duration: 18,
  cars: [
    standing(p1, 0.27, {
      lateral: [[p1.u, p1.d], [60, -4.2], [170, -3.2], [225, -1.4], [255, 0]],
      pace: [[150, 1], [200, 0.99]],
    }),
    standing(p2, 0.17, {
      lateral: [[p2.u, p2.d], [90, 1.6], [200, 1.3], [238, 3.6], [270, 3.0], [330, 0]],
      pace: [[0, 1.02], [150, 1.02], [215, 0.9], [300, 0.93], [360, 1]],
    }),
    // The midfield keeps two files out of the hairpin, then funnels into one on the descent.
    standing(p3, 0.24, { lateral: [[p3.u, p3.d], [140, -4], [240, -2.2], [330, -1.1], [480, -1.1], [560, 0]] }),
    standing(p4, 0.21, { lateral: [[p4.u, p4.d], [100, 1.5], [240, 2.6], [330, 1.1], [500, 1.1], [580, 0]] }),
    standing(p5, 0.3, { lateral: [[p5.u, p5.d], [150, -3.8], [250, -1.2], [340, -1.1], [520, -1.1], [600, 0]] }),
    standing(p6, 0.22, { lateral: [[p6.u, p6.d], [100, 1.5], [250, 2.4], [350, 1.1], [540, 1.1], [620, 0]] }),
    standing(p7, 0.26, { lateral: [[p7.u, p7.d], [150, -3.6], [260, -1.2], [360, -1.1], [560, -1.1], [640, 0]] }),
    standing(p8, 0.2, { lateral: [[p8.u, p8.d], [110, 1.4], [260, 2.2], [380, 1.1], [580, 1.1], [660, 0]] }),
  ],
}

const timeline = { duration: ACT3_SCENARIO.duration, lead: 0.06, tail: 0.1 }

export const ACT3: RaceAct = {
  act: 2,
  zones: ['spa-start', 'la-source', 'raidillon'],
  scenario: ACT3_SCENARIO,
  timeline,
  lap: 1,
  hero: 0,
  dusk: 0.1,
  shots: [
    // The wall of cars charging at a low camera on the straight.
    { kind: 'fixed', at: 0, car: 0, spot: { u: 70, side: -7.5, height: 0.55 }, look: { along: -6, side: 3, height: 0.8 }, fov: 16, fovTo: 24 },
    // Camera car ahead of the front row: the Red Bull draws alongside.
    {
      kind: 'follow',
      at: 3.9,
      car: 0,
      rig: { along: 16, side: -1.2, height: 1.3, lookAlong: -4, lookSide: -1, lookHeight: 0.5 },
      to: { along: 12 },
      latch: 0,
      fov: 30,
      shake: 0.02,
    },
    // High above the outside of La Source: the pack funnels into the hairpin.
    { kind: 'fixed', at: 6.2, car: 0, spot: { u: 252, side: 42, height: 24 }, look: { along: -12, side: 2, height: 0 }, fov: 34, fovTo: 30 },
    // Behind the Red Bull, out of the hairpin, the Mercedes ahead.
    {
      kind: 'follow',
      at: 10.6,
      car: 1,
      rig: { along: -9, side: 0, height: 1.7, lookAlong: 14, lookSide: 0, lookHeight: 0.9 },
      latch: 0.8,
      fov: 36,
      shake: 0.025,
    },
    // Onboard the leader, down the hill towards Eau Rouge.
    { kind: 'onboard', at: 13.6, car: 0, fov: 56, shake: 0.006 },
    // Helicopter behind the leader: the pack dives down the hill, the Raidillon ahead.
    {
      kind: 'follow',
      at: 15.9,
      car: 0,
      rig: { along: -40, side: 4, height: 16, lookAlong: 45, lookSide: 0, lookHeight: 0 },
      to: { along: -30, height: 12 },
      latch: 0.2,
      fov: 34,
    },
  ],
  captions: timedCaptions(timeline, [
    { from: -1, to: 3.8, index: '01', title: 'Tour 1 sur 44', body: '44 tours de 7,004 km : un peu plus de 308 km de course.' },
    {
      from: 3.9,
      to: 6.1,
      index: '02',
      title: 'Des pneus plus étroits',
      body: '280 mm à l’avant, 375 mm à l’arrière en 2026 : moins de gomme au sol pour s’élancer.',
    },
    {
      from: 6.2,
      to: 10.5,
      index: '03',
      title: 'La Source',
      body: 'L’épingle la plus lente du tour. Dans notre modèle, la voiture de tête y descend sous les 60 km/h.',
    },
    { from: 10.6, to: 13.5, index: '04', title: '768 kg', body: 'La masse minimale d’une monoplace 2026, pilote compris : 30 kg de moins qu’en 2025.' },
    { from: 13.6, to: 99, index: '05', title: 'Vers l’Eau Rouge', body: 'La descente, puis le mur du Raidillon : jusqu’à 17 % de pente.' },
  ]),
}
