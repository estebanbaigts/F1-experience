import { CanvasTexture, SRGBColorSpace } from 'three'
import type { ScreenKind } from './layout'

const W = 512
const H = 288
const MONO = "'JetBrains Mono Variable', ui-monospace, monospace"
/** Redraws per second: enough for scrolling traces, cheap to upload. */
const RATE = 12

/** Deterministic pseudo-random sequence: the screens tell the same story on every visit. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const LANES = [
  { label: 'SPEED', color: null },
  { label: 'THROTTLE', color: '#e8ecf2' },
  { label: 'BRAKE', color: '#ff2a1f' },
] as const
const SAMPLES = Math.floor((W - 126) / 4)

const pad = (n: number, width: number) => String(n).padStart(width, '0')
const lapTime = (ms: number) => `${Math.floor(ms / 60000)}:${pad(Math.floor((ms % 60000) / 1000), 2)}.${pad(ms % 1000, 3)}`
const sectorTime = (ms: number) => `${Math.floor(ms / 1000)}.${pad(ms % 1000, 3)}`

export interface TelemetryScreen {
  readonly texture: CanvasTexture
  /** Advances the data to time `t` (seconds); redraws at most `RATE` times per second. */
  update(t: number): void
}

/**
 * Pit wall style screen drawn on a canvas, with live-looking data. All figures are fictional.
 */
export function createTelemetryScreen(kind: ScreenKind, accent: string, seed: number): TelemetryScreen {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const rand = rng(seed)

  // Traces: one random walk per lane, scrolled left as new samples arrive.
  const traces = LANES.map(() => Array.from({ length: SAMPLES }, () => 0.5))
  const lanes = traces.map(() => 0.5)
  const step = () =>
    traces.forEach((trace, i) => {
      lanes[i] = Math.min(1, Math.max(0, lanes[i]! + (rand() - 0.5) * 0.22))
      trace.shift()
      trace.push(lanes[i]!)
    })
  for (let k = 0; k < SAMPLES; k++) step()

  // Timing: sector times wander by a few hundredths from lap to lap.
  const sectors = [28412, 31904, 24377]
  const best = [...sectors]
  // Tyres: surface temperatures (inner, middle, outer) for each corner.
  const temps = [
    [96, 98, 101],
    [97, 99, 100],
    [104, 107, 105],
    [103, 106, 104],
  ]

  let tick = -1

  const draw = (t: number) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#07080a'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#14161a'
    ctx.lineWidth = 1
    for (let x = 0; x < W; x += 32) ctx.strokeRect(x, 0, 32, H)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, W, 4)
    ctx.fillStyle = '#e8ecf2'
    ctx.font = `600 11px ${MONO}`
    const title = kind === 'traces' ? 'TELEMETRY · LIVE' : kind === 'timing' ? 'LAP TIMING · FP3' : 'TYRE TEMP · °C'
    ctx.fillText(title, 16, 24)
    // Blinking "live" dot.
    if (Math.floor(t * 1.5) % 2 === 0) {
      ctx.fillStyle = '#ff2a1f'
      ctx.beginPath()
      ctx.arc(W - 22, 20, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    if (kind === 'traces') {
      traces.forEach((trace, i) => {
        const top = 40 + i * 80
        ctx.fillStyle = '#8a9099'
        ctx.font = `500 13px ${MONO}`
        ctx.fillText(LANES[i]!.label, 16, top + 14)
        ctx.strokeStyle = LANES[i]!.color ?? accent
        ctx.lineWidth = 2
        ctx.beginPath()
        trace.forEach((v, k) => {
          const x = 110 + k * 4
          const y = top + 60 - v * 50
          if (k === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.stroke()
      })
    } else if (kind === 'timing') {
      const rows: [label: string, value: string, color: string][] = sectors.map((ms, i) => [
        `S${i + 1}`,
        sectorTime(ms),
        ms <= best[i]! ? '#a35cff' : '#e8ecf2',
      ])
      const lap = sectors.reduce((a, b) => a + b, 0)
      rows.push(['LAP', lapTime(lap), accent])
      rows.forEach(([label, value, color], i) => {
        const y = 64 + i * 52
        ctx.fillStyle = '#8a9099'
        ctx.font = `600 15px ${MONO}`
        ctx.fillText(label, 24, y)
        ctx.fillStyle = color
        ctx.font = `700 34px ${MONO}`
        ctx.fillText(value, 120, y + 6)
      })
    } else {
      temps.forEach((corner, i) => {
        const x = 40 + (i % 2) * 230
        const y = 40 + Math.floor(i / 2) * 120
        ctx.strokeStyle = '#2a2d33'
        ctx.lineWidth = 2
        ctx.strokeRect(x, y, 180, 96)
        corner.forEach((temp, k) => {
          const heat = (temp - 90) / 20
          ctx.fillStyle = heat > 0.65 ? '#ff2a1f' : heat > 0.4 ? accent : '#3d6bff'
          ctx.fillRect(x + 10 + k * 56, y + 12, 48, 50)
          ctx.fillStyle = '#e8ecf2'
          ctx.font = `600 14px ${MONO}`
          ctx.fillText(`${temp}°`, x + 16 + k * 56, y + 84)
        })
      })
    }
    texture.needsUpdate = true
  }

  return {
    texture,
    update(t) {
      const next = Math.floor(t * RATE)
      if (next === tick) return
      const steps = tick < 0 ? 0 : Math.min(next - tick, 8)
      for (let k = 0; k < steps; k++) {
        step()
        // About every four seconds: a new sector time, a tyre temperature drifting.
        if (rand() < 1 / (RATE * 4)) {
          const i = Math.floor(rand() * 3)
          sectors[i] = sectors[i]! + Math.round((rand() - 0.55) * 140)
          best[i] = Math.min(best[i]!, sectors[i]!)
        }
        if (rand() < 1 / (RATE * 1.5)) {
          const corner = temps[Math.floor(rand() * 4)]!
          const k2 = Math.floor(rand() * 3)
          corner[k2] = Math.min(110, Math.max(92, corner[k2]! + (rand() < 0.5 ? -1 : 1)))
        }
      }
      tick = next
      draw(t)
    },
  }
}
