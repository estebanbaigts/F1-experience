import { asset } from '../lib/asset'

/**
 * The eleven 2026 entries. Names are cited for information only: the project is
 * unofficial and reproduces no team or sponsor logo.
 *
 * Livery colours are hand-picked approximations of each team's public colour scheme
 * ("livery studies"), not official colour references.
 * Sources for chassis and drivers: see docs/asset-inventory.md.
 */

export type LiveryPattern =
  /** Primary body, secondary below `splitHeight`. */
  | 'lower-split'
  /** Left half primary, right half secondary (seen from the cockpit). */
  | 'lateral-split'
  /** Primary at the nose fading into secondary at the tail. */
  | 'longitudinal-fade'

export interface Livery {
  readonly primary: string
  readonly secondary: string
  readonly accent: string
  readonly pattern: LiveryPattern
  /** Height in metres (car space) of the lower split / fade midpoint. */
  readonly splitHeight: number
  /** Width in metres of the accent stripe along the centreline; 0 for none. */
  readonly stripeWidth: number
}

/** Third-party 3D model of the actual car. Licence and credit: CREDITS.md. */
export interface TeamModel {
  readonly url: string
  readonly title: string
  readonly author: string
  readonly source: string
  readonly license: 'CC-BY-4.0'
  /** Measured 2026 dimensional compliance; see docs/asset-inventory.md. */
  readonly note?: string
}

export interface Team {
  readonly id: string
  readonly name: string
  /** The name as people say it, for a button. */
  readonly short: string
  /** Three letters for the timing tower. */
  readonly code: string
  /** The team's colour in the interface (hand-picked approximation, like the liveries). */
  readonly colour: string
  readonly chassis: string
  readonly drivers: readonly [string, string]
  /** Fallback livery for the procedural APEX-26 when no model is available. */
  readonly livery: Livery
  readonly model?: TeamModel
}

const DAVE_LOVE = 'Dave Love (sketchfab.com/Tyler_Dave)'

export const TEAMS: readonly Team[] = [
  {
    id: 'mclaren',
    name: 'McLaren',
    short: 'McLaren',
    code: 'MCL',
    colour: '#FF7A00',
    chassis: 'MCL40',
    drivers: ['Lando Norris', 'Oscar Piastri'],
    livery: { primary: '#FF7A00', secondary: '#16181C', accent: '#16181C', pattern: 'lower-split', splitHeight: 0.36, stripeWidth: 0 },
  },
  {
    id: 'ferrari',
    name: 'Scuderia Ferrari',
    short: 'Ferrari',
    code: 'FER',
    colour: '#E0102A',
    chassis: 'SF-26',
    drivers: ['Charles Leclerc', 'Lewis Hamilton'],
    livery: { primary: '#C8001E', secondary: '#C8001E', accent: '#F4F4F4', pattern: 'lower-split', splitHeight: 0.2, stripeWidth: 0.05 },
    model: {
      url: asset('assets/cars/ferrari.glb'),
      title: '2026 Ferrari SF-26',
      author: DAVE_LOVE,
      source: 'https://sketchfab.com/3d-models/2026-ferrari-sf-26-e5ca6cecdc42449283f4bed27360f2a7',
      license: 'CC-BY-4.0',
      note: 'Measured wheelbase ≈ 3.52 m, above the 3.40 m limit of 2026.',
    },
  },
  {
    id: 'red-bull',
    name: 'Oracle Red Bull Racing',
    short: 'Red Bull',
    code: 'RBR',
    colour: '#3456C8',
    chassis: 'RB22',
    drivers: ['Max Verstappen', 'Isack Hadjar'],
    livery: { primary: '#1B2448', secondary: '#C4122F', accent: '#FFC400', pattern: 'lower-split', splitHeight: 0.24, stripeWidth: 0.04 },
    model: {
      url: asset('assets/cars/red-bull.glb'),
      title: '2026 Redbull RB22',
      author: DAVE_LOVE,
      source: 'https://sketchfab.com/3d-models/2026-redbull-rb22-0a3d24a58e0549d591a5a48c22eec383',
      license: 'CC-BY-4.0',
    },
  },
  {
    id: 'mercedes',
    name: 'Mercedes-AMG PETRONAS',
    short: 'Mercedes',
    code: 'MER',
    colour: '#00D7B6',
    chassis: 'W17',
    drivers: ['George Russell', 'Kimi Antonelli'],
    livery: { primary: '#BFC4CA', secondary: '#0D0E10', accent: '#00D7B6', pattern: 'longitudinal-fade', splitHeight: 0.42, stripeWidth: 0.025 },
    model: {
      url: asset('assets/cars/mercedes.glb'),
      title: '2026 Mercedes W17',
      author: DAVE_LOVE,
      source: 'https://sketchfab.com/3d-models/2026-mercedes-w17-b806f1e70aa343219e7158169549b97b',
      license: 'CC-BY-4.0',
    },
  },
  {
    id: 'aston-martin',
    name: 'Aston Martin',
    short: 'Aston Martin',
    code: 'AMR',
    colour: '#00866F',
    chassis: 'AMR26',
    drivers: ['Fernando Alonso', 'Lance Stroll'],
    livery: { primary: '#00483D', secondary: '#002A24', accent: '#CEDC00', pattern: 'lower-split', splitHeight: 0.3, stripeWidth: 0.03 },
  },
  {
    id: 'haas',
    name: 'TGR Haas',
    short: 'Haas',
    code: 'HAA',
    colour: '#D9DCDF',
    chassis: 'VF-26',
    drivers: ['Esteban Ocon', 'Oliver Bearman'],
    livery: { primary: '#F2F2F2', secondary: '#18191B', accent: '#E3001B', pattern: 'lower-split', splitHeight: 0.4, stripeWidth: 0.04 },
  },
  {
    id: 'racing-bulls',
    name: 'Visa Cash App Racing Bulls',
    short: 'Racing Bulls',
    code: 'RCB',
    colour: '#4B6FE8',
    chassis: 'VCARB 03',
    drivers: ['Liam Lawson', 'Arvid Lindblad'],
    livery: { primary: '#F4F5F7', secondary: '#1B3FD1', accent: '#E30A2E', pattern: 'longitudinal-fade', splitHeight: 0.5, stripeWidth: 0 },
  },
  {
    id: 'williams',
    name: 'Atlassian Williams',
    short: 'Williams',
    code: 'WIL',
    colour: '#00A3E0',
    chassis: 'FW48',
    drivers: ['Carlos Sainz', 'Alex Albon'],
    livery: { primary: '#0B2A6F', secondary: '#05112E', accent: '#00A3E0', pattern: 'lower-split', splitHeight: 0.32, stripeWidth: 0.03 },
  },
  {
    id: 'alpine',
    name: 'BWT Alpine',
    short: 'Alpine',
    code: 'ALP',
    colour: '#FF5FA2',
    chassis: 'A526',
    drivers: ['Pierre Gasly', 'Franco Colapinto'],
    livery: { primary: '#0D4FB0', secondary: '#FF5FA2', accent: '#F4F5F7', pattern: 'longitudinal-fade', splitHeight: 0.5, stripeWidth: 0 },
  },
  {
    id: 'audi',
    name: 'Audi Revolut',
    short: 'Audi',
    code: 'AUD',
    colour: '#F50537',
    chassis: 'R26',
    drivers: ['Nico Hülkenberg', 'Gabriel Bortoleto'],
    livery: { primary: '#C3C7CB', secondary: '#121314', accent: '#F50537', pattern: 'lower-split', splitHeight: 0.42, stripeWidth: 0.03 },
    model: {
      url: asset('assets/cars/audi.glb'),
      title: '2026 Audi R26',
      author: DAVE_LOVE,
      source: 'https://sketchfab.com/3d-models/2026-audi-r26-32bf228264b047669b100b0f1b8769ac',
      license: 'CC-BY-4.0',
    },
  },
  {
    id: 'cadillac',
    name: 'Cadillac',
    short: 'Cadillac',
    code: 'CAD',
    colour: '#B5B5B5',
    chassis: 'MAC-26',
    drivers: ['Sergio Pérez', 'Valtteri Bottas'],
    livery: { primary: '#0E0E0F', secondary: '#F2F2F2', accent: '#B5B5B5', pattern: 'lateral-split', splitHeight: 0, stripeWidth: 0 },
  },
]

export function getTeam(id: string): Team {
  const team = TEAMS.find((t) => t.id === id)
  if (!team) throw new Error(`Unknown team "${id}"`)
  return team
}
