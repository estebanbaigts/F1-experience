import type { Lang } from '../i18n/lang'

/** What went wrong, in words a visitor can act on (or pass on), from whatever was thrown. */
export function describeError(error: unknown, lang: Lang = 'en'): string {
  const fr = lang === 'fr'
  const message = error instanceof Error ? error.message : String(error)
  // useGLTF: "Could not load /assets/x.glb: <reason>". A missing file comes back as the page itself.
  const asset = /Could not load (\S+?):/.exec(message)
  if (asset) return fr ? `Fichier introuvable ou illisible : ${asset[1]}` : `Missing or unreadable file: ${asset[1]}`
  if (/dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(message)) {
    return fr ? "Le code du film n'a pas pu être téléchargé." : 'The film’s code could not be downloaded.'
  }
  const line = message.split('\n')[0]!.trim()
  return line.length > 300 ? `${line.slice(0, 300)}…` : line || (fr ? 'Erreur inconnue.' : 'Unknown error.')
}
