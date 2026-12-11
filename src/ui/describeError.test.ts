import { describe, expect, it } from 'vitest'
import { describeError } from './describeError'

describe('describeError', () => {
  it('names the model that could not be loaded', () => {
    const error = new Error(`Could not load /assets/box/wheel.glb: Unexpected token '<', "<!doctype "... is not valid JSON`)
    expect(describeError(error)).toBe('Missing or unreadable file: /assets/box/wheel.glb')
    expect(describeError(error, 'fr')).toBe('Fichier introuvable ou illisible : /assets/box/wheel.glb')
  })

  it('says when the film code itself did not arrive', () => {
    expect(describeError(new TypeError('Failed to fetch dynamically imported module: http://x/Experience.js'), 'fr')).toBe(
      "Le code du film n'a pas pu être téléchargé.",
    )
  })

  it('keeps the first line of anything else, shortened', () => {
    expect(describeError(new Error('Boom\nstack'))).toBe('Boom')
    expect(describeError('x'.repeat(400))).toHaveLength(301)
    expect(describeError(new Error(''))).toBe('Unknown error.')
    expect(describeError(new Error(''), 'fr')).toBe('Erreur inconnue.')
  })
})
