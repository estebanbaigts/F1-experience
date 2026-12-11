/** What went wrong, in words a visitor can act on (or pass on), from whatever was thrown. */
export function describeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  // useGLTF: "Could not load /assets/x.glb: <reason>". A missing file comes back as the page itself.
  const asset = /Could not load (\S+?):/.exec(message)
  if (asset) return `Fichier introuvable ou illisible : ${asset[1]}`
  if (/dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(message)) {
    return "Le code du film n'a pas pu être téléchargé."
  }
  const line = message.split('\n')[0]!.trim()
  return line.length > 300 ? `${line.slice(0, 300)}…` : line || 'Erreur inconnue.'
}
