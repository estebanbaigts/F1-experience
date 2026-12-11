import { timedCaptions, type RaceAct } from '../raceAct'
import { raceSpeedAt, type Scenario } from '../sim'

/**
 * Lap 44, the last one: Blanchimont flat out, then the run to the Bus Stop. The Mercedes,
 * within a second, has Overtake Mode in turn; it dives to the inside and brakes later.
 */
const LEAD = 5760

export const ACT6_SCENARIO: Scenario = {
  duration: 12,
  cars: [
    {
      team: 'red-bull',
      u: LEAD,
      d: 0,
      v: raceSpeedAt(LEAD),
      pace: [[6480, 1], [6530, 0.95], [6640, 0.95], [6700, 1]],
      lateral: [[6540, 0], [6580, 1.2], [6640, 0]],
    },
    {
      team: 'mercedes',
      u: LEAD - 26,
      d: 0,
      v: raceSpeedAt(LEAD - 26),
      overtake: [[6050, 0], [6100, 1], [6470, 1], [6500, 0]],
      pace: [[6450, 1], [6500, 1.04], [6600, 1.04], [6640, 1]],
      lateral: [[6260, 0], [6380, -3.2], [6560, -3.2], [6600, -1], [6640, 0]],
    },
    { team: 'ferrari', u: LEAD - 230, d: 0, v: raceSpeedAt(LEAD - 230), pace: [[0, 0.985]] },
  ],
}

const timeline = { duration: ACT6_SCENARIO.duration, lead: 0.06, tail: 0.1 }

export const ACT6: RaceAct = {
  act: 5,
  zones: ['blanchimont', 'bus-stop', 'spa-start'],
  scenario: ACT6_SCENARIO,
  timeline,
  lap: 44,
  hero: 1,
  dusk: 0.5,
  shots: [
    // Blanchimont, long lens from a camera car ahead: both cars flat out through the curve.
    {
      kind: 'follow',
      at: 0,
      car: 0,
      rig: { along: 28, side: -4, height: 2.6, lookAlong: -12, lookSide: 0, lookHeight: 0.5 },
      to: { along: 22 },
      latch: 0,
      fov: 18,
      shake: 0.015,
    },
    // Chase cam on the Mercedes.
    {
      kind: 'follow',
      at: 3,
      car: 1,
      rig: { along: -9, side: 0, height: 2.1, lookAlong: 24, lookSide: 0, lookHeight: 0.6 },
      latch: 0.85,
      fov: 34,
      shake: 0.025,
    },
    // Onboard the Mercedes as it pulls to the inside.
    { kind: 'onboard', at: 6, car: 1, fov: 54, shake: 0.006 },
    // High on the inside of the Bus Stop.
    { kind: 'fixed', at: 8.4, car: 1, spot: { u: 6578, side: -24, height: 11 }, look: { along: 4, side: 0, height: 0 }, fov: 30, fovTo: 34 },
  ],
  captions: timedCaptions(timeline, [
    {
      from: -1,
      to: 2.9,
      index: '01',
      title: 'Dernier tour',
      body: 'Blanchimont, à fond : plus de 320 km/h dans notre modèle.',
    },
    {
      from: 3,
      to: 5.9,
      index: '02',
      title: 'Dans la seconde',
      body: 'À moins d’une seconde de la Red Bull, la Mercedes a droit à son tour à l’Overtake Mode.',
    },
    {
      from: 6,
      to: 8.3,
      index: '03',
      title: 'Freiner plus tard',
      body: 'De 320 à moins de 100 km/h en 130 m environ, dans notre modèle.',
    },
    { from: 8.4, to: 99, index: '04', title: 'Bus Stop', body: 'Par l’intérieur, la Mercedes reprend la tête.' },
  ]),
}
