import type { RaceAct } from '../raceAct'
import { ACT3 } from './act3'
import { ACT4 } from './act4'
import { ACT5 } from './act5'
import { ACT6 } from './act6'
import { ACT7 } from './act7'

/** The race acts, in film order: Acts III to VII. */
export const RACE_ACTS: readonly RaceAct[] = [ACT3, ACT4, ACT5, ACT6, ACT7]

/** The race act playing as act number `act` of the film, if it is one. */
export const raceActOf = (act: number): RaceAct | undefined => RACE_ACTS.find((r) => r.act === act)
