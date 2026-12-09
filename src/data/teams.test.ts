import { describe, expect, it } from 'vitest'
import { getTeam, TEAMS } from './teams'

describe('TEAMS', () => {
  it('lists the eleven 2026 entries with unique ids and chassis', () => {
    expect(TEAMS).toHaveLength(11)
    expect(new Set(TEAMS.map((t) => t.id)).size).toBe(11)
    expect(new Set(TEAMS.map((t) => t.chassis)).size).toBe(11)
  })
  it('uses valid hex colours for every livery', () => {
    for (const { livery } of TEAMS) {
      for (const c of [livery.primary, livery.secondary, livery.accent]) expect(c).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })
  it('throws on an unknown team', () => {
    expect(() => getTeam('nope')).toThrow()
  })
})

describe('team models', () => {
  it('point to optimised GLB files that exist in public/', () => {
    const files = Object.keys(import.meta.glob('/public/assets/cars/*.glb')).map((f) => f.replace('/public', ''))
    const withModel = TEAMS.filter((t) => t.model)
    expect(withModel.length).toBeGreaterThan(0)
    for (const t of withModel) expect(files).toContain(t.model!.url)
  })
})
