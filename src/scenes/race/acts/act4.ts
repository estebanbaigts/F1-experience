import { timedCaptions, type RaceAct } from '../raceAct'
import { raceSpeedAt, type Scenario } from '../sim'

/**
 * Lap 31: down to Eau Rouge and up the Raidillon, flat out. The Red Bull sits in the
 * Mercedes' tow all the way up the hill and pulls out at the top, ready for the Kemmel straight.
 */
const LEAD = 600

export const ACT4_SCENARIO: Scenario = {
  duration: 11,
  cars: [
    { team: 'mercedes', u: LEAD, d: 0, v: raceSpeedAt(LEAD) },
    {
      team: 'red-bull',
      u: LEAD - 34,
      d: 0,
      v: raceSpeedAt(LEAD - 34),
      pace: [[900, 1], [960, 1.025], [1100, 1.025], [1160, 1]],
      lateral: [[1300, 0], [1420, -1.9]],
    },
    { team: 'ferrari', u: LEAD - 190, d: 0, v: raceSpeedAt(LEAD - 190), pace: [[0, 0.985]] },
  ],
}

const timeline = { duration: ACT4_SCENARIO.duration, lead: 0.08, tail: 0.1 }

export const ACT4: RaceAct = {
  act: 3,
  zones: ['la-source', 'raidillon', 'kemmel'],
  scenario: ACT4_SCENARIO,
  timeline,
  lap: 31,
  hero: 0,
  dusk: 0.25,
  shots: [
    // Camera car ahead, low, down the hill into Eau Rouge: the Red Bull right behind.
    {
      kind: 'follow',
      at: 0,
      car: 0,
      rig: { along: 15, side: -0.8, height: 0.9, lookAlong: -6, lookSide: -0.4, lookHeight: 0.5 },
      to: { along: 12 },
      latch: 0,
      fov: 24,
      shake: 0.02,
    },
    // Tracking alongside through the compression.
    {
      kind: 'follow',
      at: 3.3,
      car: 0,
      rig: { along: -4, side: -6.5, height: 1.4, lookAlong: -3, lookSide: 0, lookHeight: 0.5 },
      to: { along: 0 },
      latch: 0,
      fov: 44,
      shake: 0.02,
    },
    // Behind the Red Bull, up the wall of the Raidillon.
    {
      kind: 'follow',
      at: 5.1,
      car: 1,
      rig: { along: -7.5, side: 0.4, height: 1.3, lookAlong: 26, lookSide: 0, lookHeight: 2 },
      latch: 0.8,
      fov: 38,
      shake: 0.025,
    },
    // Long lens at the start of the Kemmel straight: the pair comes over the hill, head on.
    { kind: 'fixed', at: 7.6, car: 0, spot: { u: 1490, side: 5.4, height: 0.8 }, look: { along: -8, side: 0, height: 0.6 }, fov: 7, fovTo: 16 },
  ],
  captions: timedCaptions(timeline, [
    {
      from: -1,
      to: 3.2,
      index: '01',
      title: 'Eau Rouge, Raidillon',
      body: 'Une compression, puis environ 40 m de dénivelé et jusqu’à 17 % de pente. Pied au plancher.',
    },
    {
      from: 3.3,
      to: 5,
      index: '02',
      title: 'Corner Mode',
      body: 'En virage, les ailerons avant et arrière restent en position d’appui maximal.',
    },
    {
      from: 5.1,
      to: 7.5,
      index: '03',
      title: 'L’aspiration',
      body: 'Dans le sillage de la Mercedes, l’air résiste moins : la Red Bull reste collée.',
    },
    {
      from: 7.6,
      to: 99,
      index: '04',
      title: 'Moins d’appui, moins de traînée',
      body: 'Objectifs du règlement 2026 : 30 % d’appui et 55 % de traînée en moins.',
    },
  ]),
}
