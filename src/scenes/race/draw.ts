import { TEAMS } from '../../data/teams'
import { createStore } from '../../lib/store'
import { createRandom, type Random } from '../../lib/random'
import { raceView } from './raceView'

/**
 * The race of the film, drawn at random on every visit: who starts where on the grid, who
 * reacts fastest to the lights, which team has the quicker car today. A draw is a seed: the
 * same seed always gives the same race (`?course=<seed>` in the address replays one).
 */

/** The teams whose real car is in the film (a licensed 3D model): two cars each on the grid. */
export const RACE_TEAMS: readonly string[] = TEAMS.filter((t) => t.model).map((t) => t.id)

/** Grid positions of the film, P1 first. */
export const GRID_SIZE = RACE_TEAMS.length * 2

/**
 * Spreads, as choices: reaction to the lights (seconds), and each team's power and cornering
 * relative to the field, with a little more or less for each of its two drivers. A percent of
 * power is about a tenth over a straight; enough for the order to change, not for a procession.
 */
const SPREAD = {
  reaction: [0.16, 0.32],
  teamPower: 0.035,
  teamPace: 0.012,
  driverPower: 0.01,
  driverPace: 0.005,
} as const

export interface DrawnCar {
  readonly team: string
  /** Seconds from lights out to the car moving. */
  readonly reaction: number
  /** Power and cornering speed relative to the field (1: the average car). */
  readonly power: number
  readonly pace: number
  /** Which way the car leaves the grid's two files towards La Source: left (1) or right (−1). */
  readonly lean: number
}

export interface RaceDraw {
  readonly seed: number
  /** The cars in grid order, P1 first. */
  readonly grid: readonly DrawnCar[]
  /** The car shown in the garage until the visitor picks another. */
  readonly garage: string
  /** Random numbers for what is decided later from the same draw, one stream per `use`. */
  readonly random: (use: number) => Random
}

const between = (random: Random, [min, max]: readonly [number, number]) => min + (max - min) * random()
const around = (random: Random, spread: number) => 1 + spread * (2 * random() - 1)

export function drawRace(seed: number): RaceDraw {
  const random = createRandom(seed)
  const order = RACE_TEAMS.flatMap((team) => [team, team])
  // Fisher–Yates: every order of the grid is as likely.
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  const teams = new Map(RACE_TEAMS.map((team) => [team, { power: around(random, SPREAD.teamPower), pace: around(random, SPREAD.teamPace) }]))
  const grid = order.map((team) => {
    const car = teams.get(team)!
    return {
      team,
      reaction: between(random, SPREAD.reaction),
      power: car.power * around(random, SPREAD.driverPower),
      pace: car.pace * around(random, SPREAD.driverPace),
      lean: random() < 0.5 ? 1 : -1,
    }
  })
  const garage = RACE_TEAMS[Math.floor(random() * RACE_TEAMS.length)]!
  return { seed, grid, garage, random: (use) => createRandom((seed ^ Math.imul(use, 0x9e3779b1)) >>> 0) }
}

/** A seed for a new race; or the one asked for in the address (`?course=<seed>`). */
export function newSeed(search = ''): number {
  const asked = Number(new URLSearchParams(search).get('course'))
  if (Number.isInteger(asked) && asked > 0) return asked >>> 0
  return (Math.floor(Math.random() * 0xfffffffe) + 1) >>> 0
}

const first = drawRace(newSeed(typeof location === 'undefined' ? '' : location.search))

/** The race of this visit, and the team the visitor follows (their pick in the garage). */
export const raceDrawStore = createStore({ draw: first, team: first.garage })

/** Draws another race, for the visitor who wants to see a different one. */
export function redraw(): void {
  raceDrawStore.set({ draw: drawRace(newSeed()) })
  raceView.set({ team: '', nth: 0 })
}

/** The visitor picks the car they follow: the one in the garage, and in the race. */
export function chooseTeam(team: string): void {
  if (!RACE_TEAMS.includes(team)) return
  raceDrawStore.set({ team })
  raceView.set({ team: '', nth: 0 })
}
