import { BOX, DESK } from '../box/layout'
import { crouchAtTyres, kneelAtWheel, seatedAtDesk, standAndTalk, walkBackAndForth, type Activity } from './activities'

/**
 * The scanned people who play the crew (Renderpeople, CC-BY 4.0, see CREDITS.md), prepared by
 * scripts/optimize-crew.mjs into public/assets/crew.
 */
export const SCANS = ['eric', 'carla', 'claudia', 'nathan', 'sophia', 'manuel'] as const
export type ScanName = (typeof SCANS)[number]

export interface CrewMember {
  readonly role: string
  /** Who plays the part. */
  readonly scan: ScanName
  readonly activity: Activity
  /** Works in this garage (the others only walk past in the pit lane). */
  readonly ownTeam: boolean
  /** Shirt, and trousers: the scans' clothes are dyed in these colours. */
  readonly kit: string
  readonly trousers: string
}

const KIT = '#16181c'
const TROUSERS = '#1d1f24'

/** Who is in the garage before the race, and what they are doing. Positions in metres. */
export const CAST: readonly CrewMember[] = [
  {
    role: 'Race engineer',
    scan: 'eric',
    ownTeam: true,
    activity: seatedAtDesk({ x: -0.78, z: DESK.z + 0.78, yaw: Math.PI, seed: 0.4 }),
    kit: KIT,
    trousers: TROUSERS,
  },
  {
    role: 'Performance engineer',
    scan: 'claudia',
    ownTeam: true,
    activity: seatedAtDesk({ x: 0.82, z: DESK.z + 0.78, yaw: Math.PI, seed: 1.7 }),
    kit: '#2a2d33',
    trousers: TROUSERS,
  },
  {
    role: 'Front-left wheel mechanic',
    scan: 'manuel',
    ownTeam: true,
    activity: kneelAtWheel({ x: -1.45, z: 1.62, yaw: Math.PI / 2, seed: 0.9 }),
    kit: KIT,
    trousers: TROUSERS,
  },
  {
    role: 'Tyre technician',
    scan: 'nathan',
    ownTeam: true,
    activity: crouchAtTyres({ x: -4.85, z: -5.55, yaw: -Math.PI / 2, seed: 2.2 }),
    kit: KIT,
    trousers: TROUSERS,
  },
  {
    role: 'Mechanic crossing the garage',
    scan: 'sophia',
    ownTeam: true,
    activity: walkBackAndForth({ from: -3.6, to: 3.4, z: -6.15, speed: 1.15, pause: 1.6, seed: 0.3 }),
    kit: KIT,
    trousers: TROUSERS,
  },
  {
    role: 'Chief mechanic',
    scan: 'carla',
    ownTeam: true,
    activity: standAndTalk({ x: 4.1, z: 2.6, yaw: (3 * Math.PI) / 4, seed: 0.6, talking: true }),
    kit: KIT,
    trousers: TROUSERS,
  },
  {
    role: 'Systems engineer',
    scan: 'eric',
    ownTeam: true,
    activity: standAndTalk({ x: 4.75, z: 1.95, yaw: -Math.PI / 4, seed: 2.9, talking: false }),
    kit: '#2a2d33',
    trousers: TROUSERS,
  },
  {
    role: 'Another team, walking down the pit lane',
    scan: 'nathan',
    ownTeam: false,
    activity: walkBackAndForth({ from: -18, to: 18, z: BOX.front + 2.9, speed: 1.35, pause: 0.8, seed: 4.1 }),
    kit: '#4a0d10',
    trousers: '#22252a',
  },
]
