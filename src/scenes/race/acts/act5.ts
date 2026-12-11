import { timedCaptions, type RaceAct } from '../raceAct'
import { raceSpeedAt, type Scenario } from '../sim'

/**
 * Lap 42: the Kemmel straight. Within a second of the Mercedes, the Red Bull has Overtake Mode:
 * the electric motor keeps its full power for longer. It pulls out to the right, draws level,
 * and takes the inside line into Les Combes.
 */
const LEAD = 1420

export const ACT5_SCENARIO: Scenario = {
  duration: 13.5,
  cars: [
    { team: 'mercedes', u: LEAD, d: 0, v: raceSpeedAt(LEAD), pace: [[2150, 1], [2190, 0.97], [2320, 0.97], [2380, 1]] },
    {
      team: 'red-bull',
      u: LEAD - 22,
      d: -1.9,
      v: raceSpeedAt(LEAD - 22),
      overtake: [[1470, 0], [1520, 1], [2180, 1], [2220, 0]],
      lateral: [[1500, -1.9], [1620, -3.6], [2190, -3.6], [2240, -2.6], [2300, 0]],
    },
    { team: 'ferrari', u: LEAD - 210, d: 0, v: raceSpeedAt(LEAD - 210), pace: [[0, 0.985]] },
  ],
}

const timeline = { duration: ACT5_SCENARIO.duration, lead: 0.06, tail: 0.1 }

export const ACT5: RaceAct = {
  act: 4,
  zones: ['raidillon', 'kemmel', 'les-combes'],
  scenario: ACT5_SCENARIO,
  timeline,
  lap: 42,
  hero: 1,
  dusk: 0.4,
  shots: [
    // Chase cam on the Red Bull, the Mercedes ahead.
    {
      kind: 'follow',
      at: 0,
      car: 1,
      rig: { along: -8.5, side: 0, height: 1.5, lookAlong: 22, lookSide: 0, lookHeight: 0.9 },
      latch: 0.85,
      fov: 34,
      shake: 0.025,
    },
    // Camera car ahead, looking back: the Red Bull pulls out of the tow.
    {
      kind: 'follow',
      at: 3,
      car: 0,
      rig: { along: 22, side: -1.4, height: 1.3, lookAlong: -6, lookSide: -1.6, lookHeight: 0.6 },
      to: { along: 15 },
      latch: 0,
      fov: 22,
      shake: 0.02,
    },
    // Alongside: the pass.
    {
      kind: 'follow',
      at: 6,
      car: 1,
      rig: { along: 3, side: -9, height: 1.2, lookAlong: 1, lookSide: 1, lookHeight: 0.6 },
      to: { along: -3 },
      latch: 0,
      fov: 36,
      shake: 0.02,
    },
    // From the outside of Les Combes: the Red Bull brakes in front.
    { kind: 'fixed', at: 8.2, car: 1, spot: { u: 2268, side: 14, height: 4 }, look: { along: 0, side: 0, height: 0.5 }, fov: 26, fovTo: 32 },
  ],
  captions: timedCaptions(timeline, [
    {
      from: -1,
      to: 2.9,
      index: '01',
      title: 'Straight Mode',
      body: 'Sur les lignes droites désignées, ailerons avant et arrière s’ouvrent pour réduire la traînée. Pour tous les pilotes.',
    },
    {
      from: 3,
      to: 5.9,
      index: '02',
      title: 'Overtake Mode',
      body: 'À moins d’une seconde de la voiture de devant, un pilote dispose d’énergie électrique en plus pour attaquer.',
    },
    {
      from: 6,
      to: 8.1,
      index: '03',
      title: '350 kW, plus longtemps',
      body: 'D’ordinaire, la puissance du MGU-K décroît à haute vitesse. En Overtake Mode, elle reste au maximum plus longtemps.',
    },
    { from: 8.2, to: 99, index: '04', title: 'Les Combes', body: 'La Red Bull freine la dernière et prend la tête.' },
  ]),
}
