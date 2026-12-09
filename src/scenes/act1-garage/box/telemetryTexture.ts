import { CanvasTexture, SRGBColorSpace } from 'three'

export type ScreenKind = 'traces' | 'timing' | 'tyres'

const W = 512
const H = 288
const MONO = "'JetBrains Mono Variable', ui-monospace, monospace"

/** Deterministic pseudo-random sequence: the screens look the same on every visit. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function drawTraces(ctx: CanvasRenderingContext2D, accent: string) {
  const rand = rng(7)
  const lanes = [
    { label: 'SPEED', color: accent },
    { label: 'THROTTLE', color: '#e8ecf2' },
    { label: 'BRAKE', color: '#ff2a1f' },
  ]
  lanes.forEach((lane, i) => {
    const top = 40 + i * 80
    ctx.fillStyle = '#8a9099'
    ctx.font = `500 13px ${MONO}`
    ctx.fillText(lane.label, 16, top + 14)
    ctx.strokeStyle = lane.color
    ctx.lineWidth = 2
    ctx.beginPath()
    let v = 0.5
    for (let x = 110; x < W - 16; x += 4) {
      v = Math.min(1, Math.max(0, v + (rand() - 0.5) * 0.25))
      const y = top + 60 - v * 50
      if (x === 110) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  })
}

function drawTiming(ctx: CanvasRenderingContext2D, accent: string) {
  ctx.font = `600 15px ${MONO}`
  const rows = [
    ['S1', '28.412', accent],
    ['S2', '31.904', '#e8ecf2'],
    ['S3', '24.377', '#a35cff'],
    ['LAP', '1:24.693', '#e8ecf2'],
  ] as const
  rows.forEach(([label, value, color], i) => {
    const y = 64 + i * 52
    ctx.fillStyle = '#8a9099'
    ctx.fillText(label, 24, y)
    ctx.fillStyle = color
    ctx.font = `700 34px ${MONO}`
    ctx.fillText(value, 120, y + 6)
    ctx.font = `600 15px ${MONO}`
  })
}

function drawTyres(ctx: CanvasRenderingContext2D, accent: string) {
  const temps = [
    [96, 98, 101],
    [97, 99, 100],
    [104, 107, 105],
    [103, 106, 104],
  ]
  temps.forEach((t, i) => {
    const x = 40 + (i % 2) * 230
    const y = 40 + Math.floor(i / 2) * 120
    ctx.strokeStyle = '#2a2d33'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, 180, 96)
    t.forEach((temp, k) => {
      const heat = (temp - 90) / 20
      ctx.fillStyle = heat > 0.65 ? '#ff2a1f' : heat > 0.4 ? accent : '#3d6bff'
      ctx.fillRect(x + 10 + k * 56, y + 12, 48, 50)
      ctx.fillStyle = '#e8ecf2'
      ctx.font = `600 14px ${MONO}`
      ctx.fillText(`${temp}°`, x + 16 + k * 56, y + 84)
    })
  })
}

/**
 * Pit wall style screen, drawn once on a canvas. All figures are fictional.
 * Redrawn when the web fonts become available so the numbers use the project's mono face.
 */
export function createTelemetryTexture(kind: ScreenKind, accent: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace

  const draw = () => {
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
    ctx.fillText(kind === 'traces' ? 'TELEMETRY · LAP 00' : kind === 'timing' ? 'BEST LAP · FP3' : 'TYRE TEMP · °C', 16, 24)
    if (kind === 'traces') drawTraces(ctx, accent)
    else if (kind === 'timing') drawTiming(ctx, accent)
    else drawTyres(ctx, accent)
    texture.needsUpdate = true
  }

  draw()
  void document.fonts?.ready.then(draw)
  return texture
}
