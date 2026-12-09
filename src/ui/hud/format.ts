const pad = (n: number) => String(n).padStart(2, '0')

/** Wall clock, 24 h: `21:04:07`. */
export function formatClock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** Remaining time before the start, never negative: `−23:59`, or `−1:02:03` past an hour. */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = `${pad(m)}:${pad(s % 60)}`
  return `−${h > 0 ? `${h}:${rest}` : rest}`
}
