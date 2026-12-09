/** Scrolls the page to a point of the film (0–1). The scene then eases there on its own. */
export function scrollToProgress(progress: number): void {
  const max = document.documentElement.scrollHeight - window.innerHeight
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: Math.round(progress * max), behavior: smooth ? 'smooth' : 'auto' })
}
