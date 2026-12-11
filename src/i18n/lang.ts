import { createStore, useStore } from '../lib/store'

/**
 * The film speaks English by default; French on request (the FR / EN switch, remembered from one
 * visit to the next).
 */
export type Lang = 'en' | 'fr'

/** A text in both languages. */
export interface Text {
  readonly en: string
  readonly fr: string
}

/** A text in English and French; a name that reads the same in both needs only one. */
export const L = (en: string, fr: string = en): Text => ({ en, fr })

const KEY = 'lights-out-lang'

function initialLang(): Lang {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'fr' ? 'fr' : 'en'
  } catch {
    return 'en'
  }
}

export const langStore = createStore<{ lang: Lang }>({ lang: initialLang() })
if (typeof document !== 'undefined') document.documentElement.lang = langStore.get().lang

export function setLang(lang: Lang): void {
  langStore.set({ lang })
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

/** The text in `lang`. */
export const tr = (text: Text, lang: Lang): string => text[lang]

export function useLang(): Lang {
  return useStore(langStore, (s) => s.lang)
}

/** `t(text)`: the text in the visitor's language, re-rendering when they switch. */
export function useT(): (text: Text) => string {
  const lang = useLang()
  return (text) => text[lang]
}
