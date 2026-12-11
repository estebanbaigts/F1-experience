import { timedCaptions, type RaceAct } from '../raceAct'
import { raceSpeedAt, type Scenario } from '../sim'
import { LAP } from '../track'

/**
 * The end of lap 44: out of the Bus Stop, the line under the gantry. The Mercedes spent its
 * energy passing; its battery recharges on the run to the line (rear lights flashing) and the
 * Red Bull, in Overtake Mode, closes in the tow. The Mercedes holds on by a few metres, then
 * both lift for the slowing-down lap.
 */
const LEAD = 6630
const LINE = LAP
const cool: [number, number][] = [[LINE + 40, 1], [LINE + 200, 0.5]]
/** The Red Bull lifts first, and drops in behind the winner before La Source. */
const coolEarly: [number, number][] = [[LINE + 10, 1], [LINE + 130, 0.42]]

export const ACT7_SCENARIO: Scenario = {
  duration: 12,
  cars: [
    {
      team: 'mercedes',
      u: LEAD,
      d: 0,
      v: raceSpeedAt(LEAD),
      pace: [[6630, 0.97], [6680, 0.97], [6720, 1], ...cool],
      harvest: [[6650, 0], [6690, 0.75], [LINE, 0.75], [LINE + 20, 0]],
    },
    {
      team: 'red-bull',
      u: LEAD - 9,
      d: 0,
      v: raceSpeedAt(LEAD - 9),
      overtake: [[6700, 0], [6740, 1]],
      lateral: [[6700, 0], [6790, 2.2], [LINE + 120, 2.2], [LINE + 200, 0]],
      pace: [[6630, 1.06], [6680, 1.06], [6720, 1], ...coolEarly],
    },
    { team: 'ferrari', u: LEAD - 230, d: 0, v: raceSpeedAt(LEAD - 230), pace: [[0, 0.985], ...cool] },
  ],
}

const timeline = { duration: ACT7_SCENARIO.duration, lead: 0.06, tail: 0.12 }

export const ACT7: RaceAct = {
  act: 6,
  // Past the line the cars run on towards La Source: its zone is the backdrop of the last shot.
  zones: ['bus-stop', 'spa-start', 'la-source'],
  scenario: ACT7_SCENARIO,
  timeline,
  lap: 44,
  hero: 0,
  finish: LINE,
  dusk: 0.6,
  shots: [
    // Behind the Red Bull, out of the Bus Stop.
    {
      kind: 'follow',
      at: 0,
      car: 1,
      rig: { along: -9, side: 0, height: 1.8, lookAlong: 18, lookSide: 0, lookHeight: 0.9 },
      latch: 0.8,
      fov: 34,
      shake: 0.025,
    },
    // Camera car ahead of the Mercedes, its rear lights flashing, the Red Bull closing.
    {
      kind: 'follow',
      at: 3,
      car: 0,
      rig: { along: 12, side: 1.2, height: 1, lookAlong: -6, lookSide: 1.2, lookHeight: 0.5 },
      to: { along: 9 },
      latch: 0,
      fov: 26,
      shake: 0.02,
    },
    // Locked off beyond the line, the flag on the right: the cars flash across it.
    {
      kind: 'fixed',
      at: 5.7,
      car: 0,
      spot: { u: LINE + 48, side: -3.5, height: 1.5 },
      aim: { u: LINE - 6, side: -3.5, height: 1.8 },
      fov: 22,
    },
    // Alongside the winner as it lifts, the Red Bull beside it.
    {
      kind: 'follow',
      at: 8,
      car: 0,
      rig: { along: 9, side: -5.5, height: 1.5, lookAlong: -1, lookSide: 0.8, lookHeight: 0.5 },
      to: { along: 4, side: -6.5, height: 2.2 },
      latch: 0,
      fov: 32,
    },
  ],
  captions: timedCaptions(timeline, [
    {
      from: -1,
      to: 2.9,
      index: '01',
      title: 'Recharge',
      body: 'Les feux arrière clignotent : la Mercedes recharge sa batterie, même pied au plancher.',
    },
    {
      from: 3,
      to: 5.6,
      index: '02',
      title: 'Énergie comptée',
      body: 'L’énergie qu’une voiture peut récupérer par tour est plafonnée, et la FIA a revu ce plafond en cours de saison.',
    },
    { from: 5.7, to: 7.9, index: '03', title: 'Drapeau à damier', body: 'La Mercedes passe la ligne avec moins d’un dixième d’avance.' },
    {
      from: 8,
      to: 99,
      index: '04',
      title: 'Course imaginaire',
      body: 'Ni résultat réel ni pilote réel : une mise en scène, sur des faits techniques sourcés.',
    },
  ]),
}
