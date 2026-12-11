import { describe, expect, it } from 'vitest'

// macOS and Windows file systems ignore case. An import without an extension, such as
// `./box/WheelStacks`, is tried as `.ts` before `.tsx`, so there it can load `wheelStacks.ts`
// instead of `WheelStacks.tsx`. Linux keeps them apart, so the mistake only shows elsewhere.
// Names in one folder must therefore differ by more than case.

/** Groups of names in one folder that are the same once case is ignored. */
function caseClashes(paths: readonly string[]): string[][] {
  const spellings = new Map<string, Set<string>>()
  for (const path of paths) {
    const parts = path.split('/')
    parts.forEach((name, i) => {
      const folder = parts.slice(0, i).join('/')
      const stem = name.split('.')[0] ?? name
      const key = `${folder.toLowerCase()}/${stem.toLowerCase()}`
      const seen = spellings.get(key) ?? new Set<string>()
      seen.add(`${folder}/${stem}`)
      spellings.set(key, seen)
    })
  }
  return [...spellings.values()].filter((s) => s.size > 1).map((s) => [...s].sort())
}

describe('file names', () => {
  it('finds names that differ only by case', () => {
    expect(caseClashes(['/src/box/WheelStacks.tsx', '/src/box/wheelStacks.ts'])).toEqual([
      ['/src/box/WheelStacks', '/src/box/wheelStacks'],
    ])
    expect(caseClashes(['/src/Box/a.ts', '/src/box/b.ts'])).toEqual([['/src/Box', '/src/box']])
    expect(caseClashes(['/src/box/WheelStacks.tsx', '/src/box/wheelPlacements.ts', '/src/box/wheelPlacements.test.ts'])).toEqual([])
  })

  it('keeps every name in src apart on case-insensitive file systems', () => {
    const paths = Object.keys(import.meta.glob('/src/**/*'))
    expect(paths.length).toBeGreaterThan(50)
    expect(caseClashes(paths)).toEqual([])
  })
})
