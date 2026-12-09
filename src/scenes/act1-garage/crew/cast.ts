import { BOX, DESK } from '../box/layout'
import { crouchAtTyres, kneelAtWheel, seatedAtDesk, standAndTalk, walkBackAndForth, type Activity } from './activities'

export interface CrewMember {
  readonly role: string
  readonly activity: Activity
  readonly skin: string
  /** Shirt and sleeves. */
  readonly kit: string
  readonly trousers: string
  /** Mechanics wear gloves; engineers' hands are bare. */
  readonly hands: string
  /** Team-coloured side panels on the shirt (0–1). Crew from other garages have none. */
  readonly stripe: number
}

const KIT = '#16181c'
const TROUSERS = '#1d1f24'
const GLOVES = '#0b0b0c'

/** Who is in the garage before the race, and what they are doing. Positions in metres. */
export const CAST: readonly CrewMember[] = [
  {
    role: 'Race engineer',
    activity: seatedAtDesk({ x: -0.78, z: DESK.z + 0.78, yaw: Math.PI, seed: 0.4 }),
    skin: '#c58c6a',
    kit: KIT,
    trousers: TROUSERS,
    hands: '#c58c6a',
    stripe: 1,
  },
  {
    role: 'Performance engineer',
    activity: seatedAtDesk({ x: 0.82, z: DESK.z + 0.78, yaw: Math.PI, seed: 1.7 }),
    skin: '#6b4430',
    kit: '#2a2d33',
    trousers: TROUSERS,
    hands: '#6b4430',
    stripe: 1,
  },
  {
    role: 'Front-left wheel mechanic',
    activity: kneelAtWheel({ x: -1.45, z: 1.62, yaw: Math.PI / 2, seed: 0.9 }),
    skin: '#e0ac8a',
    kit: KIT,
    trousers: TROUSERS,
    hands: GLOVES,
    stripe: 1,
  },
  {
    role: 'Tyre technician',
    activity: crouchAtTyres({ x: -4.85, z: -5.55, yaw: -Math.PI / 2, seed: 2.2 }),
    skin: '#8d5a3c',
    kit: KIT,
    trousers: TROUSERS,
    hands: GLOVES,
    stripe: 1,
  },
  {
    role: 'Mechanic crossing the garage',
    activity: walkBackAndForth({ from: -3.6, to: 3.4, z: -6.15, speed: 1.15, pause: 1.6, seed: 0.3 }),
    skin: '#d9a07c',
    kit: KIT,
    trousers: TROUSERS,
    hands: GLOVES,
    stripe: 1,
  },
  {
    role: 'Chief mechanic',
    activity: standAndTalk({ x: 4.1, z: 2.6, yaw: (3 * Math.PI) / 4, seed: 0.6, talking: true }),
    skin: '#b07a58',
    kit: KIT,
    trousers: TROUSERS,
    hands: GLOVES,
    stripe: 1,
  },
  {
    role: 'Systems engineer',
    activity: standAndTalk({ x: 4.75, z: 1.95, yaw: -Math.PI / 4, seed: 2.9, talking: false }),
    skin: '#5a3a28',
    kit: '#2a2d33',
    trousers: TROUSERS,
    hands: '#5a3a28',
    stripe: 1,
  },
  {
    role: 'Another team, walking down the pit lane',
    activity: walkBackAndForth({ from: -18, to: 18, z: BOX.front + 2.9, speed: 1.35, pause: 0.8, seed: 4.1 }),
    skin: '#c99573',
    kit: '#4a0d10',
    trousers: '#22252a',
    hands: '#c99573',
    stripe: 0,
  },
]
