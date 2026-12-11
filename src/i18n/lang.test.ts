import { describe, expect, it } from 'vitest'
import { L, langStore, setLang, tr } from './lang'

describe('lang', () => {
  it('speaks English until the visitor asks for French', () => {
    expect(langStore.get().lang).toBe('en')
    setLang('fr')
    expect(langStore.get().lang).toBe('fr')
    setLang('en')
    expect(langStore.get().lang).toBe('en')
  })

  it('reads a text in either language; a name needs writing once', () => {
    const corner = L('Eau Rouge')
    expect(tr(corner, 'fr')).toBe('Eau Rouge')
    const finish = L('Finish', 'Arrivée')
    expect(tr(finish, 'en')).toBe('Finish')
    expect(tr(finish, 'fr')).toBe('Arrivée')
  })
})
