/**
 * Extracts the lap of Spa-Francorchamps from the source model: centre line, edges, heights
 * (camber included) and the racing line.
 *
 *   node scripts/extract-track.mjs <source/scene.gltf>
 *   TRACK_DEBUG=<file.png> node scripts/extract-track.mjs <source/scene.gltf>   (debug files)
 *
 * Method:
 * 1. The ground is rasterised from above (0.5 m per pixel). A pixel is track where the asphalt
 *    is the top surface: the asphalt also runs under the gravel traps, kerbs and turf.
 * 2. A path is followed from the grid, step by step, centred between the edges, to get a rough
 *    lap; it is smoothed and resampled every STEP metres.
 * 3. Edges: along each normal, the candidates are the painted lines (exact intersections with
 *    their triangles) and the end of the asphalt. Each edge is the smoothest chain of candidates
 *    around the lap (dynamic programming), never inside the rubber. The centre line is then
 *    re-centred between the edges, twice.
 * 4. Racing line: the middle of the rubber laid down by the cars (the groove1 decal of the
 *    model, about 5 m wide), smoothed by least squares, MARGIN inside the edges.
 *
 * Output (grid frame, see scripts/lib/spa.mjs): src/scenes/race/data/spa-track.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { ASPHALT, COVER, GROOVES, LINES, computeFrame, materialName, primitivesOf, readFlattened, trianglesOf } from './lib/spa.mjs'

const RES = 0.5
/** Spacing of the points written out, in metres along the track. */
const STEP = 4
/** Distance kept between the car's centre and an edge line on the racing line. */
const MARGIN = 0.8

const source = process.argv[2]
if (!source) {
  console.error('Usage: node scripts/extract-track.mjs <scene.gltf>')
  process.exit(1)
}

const doc = await readFlattened(source)
const frame = computeFrame(doc)

// 1. Triangles of the ground, in the grid frame: asphalt, what covers it, lines and rubber.
const asphalt = []
const cover = []
const lines = []
const grooves = GROOVES.map(() => [])
for (const { prim } of primitivesOf(doc)) {
  const name = materialName(prim)
  const g = GROOVES.findIndex((re) => re.test(name))
  const target = ASPHALT.test(name) ? asphalt : COVER.test(name) ? cover : LINES.test(name) ? lines : g >= 0 ? grooves[g] : null
  if (!target) continue
  const pos = prim.getAttribute('POSITION')
  const { count, at } = trianglesOf(prim)
  const a = [0, 0, 0]
  for (let t = 0; t < count; t += 3) {
    const tri = []
    for (let k = 0; k < 3; k++) {
      pos.getElement(at(t + k), a)
      tri.push(frame.toFrame(a[0], a[1], a[2]))
    }
    target.push(tri)
  }
}
console.log(`${asphalt.length} asphalt, ${cover.length} cover, ${lines.length} line triangles`)

// 2. Raster from above.
let minX = Infinity
let minZ = Infinity
let maxX = -Infinity
let maxZ = -Infinity
for (const tri of asphalt) {
  for (const [x, , z] of tri) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
  }
}
minX -= 5
minZ -= 5
const W = Math.ceil((maxX - minX + 5) / RES)
const H = Math.ceil((maxZ - minZ + 5) / RES)
const height = new Float32Array(W * H).fill(NaN)
const coverHeight = new Float32Array(W * H).fill(NaN)
const lineMask = new Uint8Array(W * H)
const grooveMask = new Uint8Array(W * H)
const cell = (x, z) => {
  const i = Math.floor((x - minX) / RES)
  const j = Math.floor((z - minZ) / RES)
  return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i
}

/** Calls visit(k, y) for every pixel centre inside the triangle, y its height there. */
function rasterise([a, b, c], visit) {
  const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - minX) / RES))
  const i1 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - minX) / RES))
  const j0 = Math.max(0, Math.floor((Math.min(a[2], b[2], c[2]) - minZ) / RES))
  const j1 = Math.min(H - 1, Math.ceil((Math.max(a[2], b[2], c[2]) - minZ) / RES))
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
  if (Math.abs(d) < 1e-9) return
  for (let j = j0; j <= j1; j++) {
    const z = minZ + (j + 0.5) * RES
    for (let i = i0; i <= i1; i++) {
      const x = minX + (i + 0.5) * RES
      const l0 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d
      const l1 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d
      const l2 = 1 - l0 - l1
      if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue
      visit(j * W + i, l0 * a[1] + l1 * b[1] + l2 * c[1])
    }
  }
}
for (const tri of asphalt) {
  rasterise(tri, (k, y) => {
    if (!(height[k] >= y)) height[k] = y
  })
}
// What covers the asphalt counts up to 2 m above it (walls, barriers), not bridges.
for (const tri of cover) {
  rasterise(tri, (k, y) => {
    if (y < height[k] + 2 && !(coverHeight[k] >= y)) coverHeight[k] = y
  })
}
for (let k = 0; k < W * H; k++) {
  if (coverHeight[k] > height[k] - 0.01) height[k] = NaN
}
grooves.forEach((tris, g) => {
  for (const tri of tris) {
    rasterise(tri, (k) => {
      grooveMask[k] |= 1 << g
    })
  }
})
// Lines are thin: sample each triangle densely instead of testing pixel centres.
for (const [a, b, c] of lines) {
  const span = Math.max(Math.hypot(b[0] - a[0], b[2] - a[2]), Math.hypot(c[0] - a[0], c[2] - a[2]), Math.hypot(c[0] - b[0], c[2] - b[2]))
  const n = Math.max(1, Math.ceil(span / 0.2))
  for (let u = 0; u <= n; u++) {
    for (let v = 0; v <= n - u; v++) {
      const l1 = u / n
      const l2 = v / n
      const l0 = 1 - l1 - l2
      const k = cell(l0 * a[0] + l1 * b[0] + l2 * c[0], l0 * a[2] + l1 * b[2] + l2 * c[2])
      if (k >= 0) lineMask[k] = 1
    }
  }
}

const groundAt = (x, z) => {
  const k = cell(x, z)
  return k < 0 ? NaN : height[k]
}
const isLine = (x, z) => {
  const k = cell(x, z)
  return k >= 0 && lineMask[k] === 1
}

/** A line near (x, z), within half a metre across the direction (nx, nz). */
const lineNear = (x, z, nx, nz) => isLine(x, z) || isLine(x + nx * 0.5, z + nz * 0.5) || isLine(x - nx * 0.5, z - nz * 0.5)

/**
 * Distance from (x, z) along (nx, nz) to the edge: a painted line that runs on along the track
 * for several metres (grid boxes and other short markings are crossed), or the end of the asphalt.
 */
function edge(x, z, nx, nz) {
  const tx = -nz
  const tz = nx
  let gap = 0
  for (let t = 0.25; t <= 20; t += 0.25) {
    const px = x + nx * t
    const pz = z + nz * t
    if (t > 1.5 && isLine(px, pz) && lineNear(px + tx * 2.5, pz + tz * 2.5, nx, nz) && lineNear(px - tx * 2.5, pz - tz * 2.5, nx, nz)) return t
    if (Number.isNaN(groundAt(px, pz))) {
      gap += 0.25
      if (gap >= 1) return t - gap
    } else gap = 0
  }
  return null
}

// 3. Follow the centre line from the grid (origin, heading +Z) until the lap closes.
const MARCH = 2
/**
 * Points the line must pass through, in lap order, where the asphalt misleads the follower:
 * the run-off of La Source continues straight on beyond the hairpin; at the Bus Stop the old
 * layout and the pit entry continue straight on while the track turns right, then left.
 */
const GUIDES = [
  [2.1, 250],
  [-35.4, 209.9],
  [15.8, -323.7],
  [-16, -300],
  [-14.2, -260],
]
let guide = 0
const raw = []
let p = [-1.1, 0]
let d = [0, 1]
/** Width of the track at the last good point: stands in for an edge that cannot be seen. */
let lastWidth = 12
/**
 * Edges at a point, measured across `dir`, or null off the track. Where one edge is missing
 * (an edge line interrupted by a run-off or a pit exit), it is placed at the last known width.
 */
function across(q, dir) {
  if (Number.isNaN(groundAt(q[0], q[1]))) return null
  const n = [dir[1], -dir[0]] // left of the direction of travel
  let l = edge(q[0], q[1], n[0], n[1])
  let r = edge(q[0], q[1], -n[0], -n[1])
  const ok = (v) => v !== null && v < 16
  if (ok(l) && ok(r) && l + r > 7 && l + r < 24) return { l, r, n, both: true }
  if (ok(l) && !ok(r) && l < lastWidth) r = lastWidth - l
  else if (ok(r) && !ok(l) && r < lastWidth) l = lastWidth - r
  else return null
  return { l, r, n, both: false }
}
for (let step = 0; step < 6000; step++) {
  // Try headings around the current one; keep the best centred, the least turned.
  let best = null
  for (let deg = -36; deg <= 36; deg += 3) {
    const a = (deg * Math.PI) / 180
    const dir = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]
    const q = [p[0] + dir[0] * MARCH, p[1] + dir[1] * MARCH]
    const w = across(q, dir)
    if (!w) continue
    let score = Math.abs(w.l - w.r) + 0.05 * Math.abs(deg) + (w.both ? 0 : 2)
    const g = GUIDES[guide]
    if (g && Math.hypot(p[0] - g[0], p[1] - g[1]) < 60) score += 3 * Math.hypot(q[0] - g[0], q[1] - g[1])
    if (!best || score < best.score) best = { score, q, w }
  }
  let q = best ? best.q : [p[0] + d[0] * MARCH, p[1] + d[1] * MARCH]
  if (best) {
    if (best.w.both) lastWidth = best.w.l + best.w.r
    const shift = Math.max(-0.8, Math.min(0.8, (best.w.l - best.w.r) / 2))
    q = [q[0] + best.w.n[0] * shift, q[1] + best.w.n[1] * shift]
  }
  const dx = q[0] - p[0]
  const dz = q[1] - p[1]
  const len = Math.hypot(dx, dz)
  d = [dx / len, dz / len]
  p = q
  raw.push(q)
  if (GUIDES[guide] && Math.hypot(q[0] - GUIDES[guide][0], q[1] - GUIDES[guide][1]) < 6) guide++
  // The lap closes when the line crosses the start again (z = 0 near the grid).
  if (step > 1000 && raw.at(-2)[1] < 0 && q[1] >= 0 && Math.abs(q[0]) < 12) {
    raw.pop()
    break
  }
}
const closed = raw.length < 5900 && Math.hypot(raw.at(-1)[0] - raw[0][0], raw.at(-1)[1] - raw[0][1]) < MARCH * 3
console.log(`${raw.length} steps, lap ${closed ? 'closed' : 'NOT closed'}`)
if (process.env.TRACK_DEBUG) {
  // Debug image: asphalt grey, lines white, followed path red (1 pixel = RES metres).
  const { default: sharp } = await import('sharp')
  const img = Buffer.alloc(W * H * 3)
  for (let k = 0; k < W * H; k++) {
    const v = lineMask[k] ? 255 : Number.isNaN(height[k]) ? 0 : 70
    img[k * 3] = img[k * 3 + 1] = img[k * 3 + 2] = v
    // Rubber on the track: groove1 dark red, groove2 brown, groove_custom olive.
    if (v === 70 && grooveMask[k] & 11) img.set(grooveMask[k] & 1 ? [120, 50, 50] : grooveMask[k] & 2 ? [120, 85, 40] : [100, 100, 40], k * 3)
  }
  for (const [x, z] of raw) {
    const k = cell(x, z)
    if (k >= 0) img.set([255, 0, 0], k * 3)
  }
  writeFileSync(process.env.TRACK_DEBUG + '.json', JSON.stringify(raw.map(([x, z]) => [x, z, Number.isNaN(groundAt(x, z)) ? 0 : 1])))
  await sharp(img, { raw: { width: W, height: H, channels: 3 } }).png().toFile(process.env.TRACK_DEBUG)
  console.log(`debug image ${W}×${H}, origin (${minX.toFixed(1)}, ${minZ.toFixed(1)})`)
}
if (!closed) process.exit(1)

/**
 * Exact crossings of a ray with a set of flat triangles (lines, rubber), for sub-pixel edges:
 * crossings(x, z, nx, nz, t0, t1) gives the merged intervals [a, b] of t where the point
 * (x + nx·t, z + nz·t) lies on one of the triangles.
 */
function crossingsOf(tris) {
  const CELL = 8
  const hash = new Map()
  const flat = tris.map(([a, b, c]) => {
    // Counter-clockwise in (x, z), so that "inside" is on the left of every edge.
    const ccw = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0
    return ccw ? [a[0], a[2], b[0], b[2], c[0], c[2]] : [a[0], a[2], c[0], c[2], b[0], b[2]]
  })
  flat.forEach((t, index) => {
    const i0 = Math.floor(Math.min(t[0], t[2], t[4]) / CELL)
    const i1 = Math.floor(Math.max(t[0], t[2], t[4]) / CELL)
    const j0 = Math.floor(Math.min(t[1], t[3], t[5]) / CELL)
    const j1 = Math.floor(Math.max(t[1], t[3], t[5]) / CELL)
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const key = i * 100003 + j
        if (!hash.has(key)) hash.set(key, [])
        hash.get(key).push(index)
      }
    }
  })
  return (x, z, nx, nz, t0, t1) => {
    const seen = new Set()
    const spans = []
    const ax = x + nx * t0
    const az = z + nz * t0
    const bx = x + nx * t1
    const bz = z + nz * t1
    for (let i = Math.floor(Math.min(ax, bx) / CELL); i <= Math.floor(Math.max(ax, bx) / CELL); i++) {
      for (let j = Math.floor(Math.min(az, bz) / CELL); j <= Math.floor(Math.max(az, bz) / CELL); j++) {
        for (const index of hash.get(i * 100003 + j) ?? []) {
          if (seen.has(index)) continue
          seen.add(index)
          const t = flat[index]
          let lo = t0
          let hi = t1
          for (let e = 0; e < 3 && lo < hi; e++) {
            const px = t[e * 2]
            const pz = t[e * 2 + 1]
            const ex = t[((e + 1) % 3) * 2] - px
            const ez = t[((e + 1) % 3) * 2 + 1] - pz
            // Inside: ex·(z − pz) − ez·(x − px) ≥ 0 along the ray, linear in t.
            const c0 = ex * (z - pz) - ez * (x - px)
            const c1 = ex * nz - ez * nx
            if (Math.abs(c1) < 1e-12) {
              if (c0 < 0) hi = lo
            } else if (c1 > 0) lo = Math.max(lo, -c0 / c1)
            else hi = Math.min(hi, -c0 / c1)
          }
          if (hi > lo) spans.push([lo, hi])
        }
      }
    }
    spans.sort((p, q) => p[0] - q[0])
    const merged = []
    for (const span of spans) {
      if (merged.length && span[0] <= merged.at(-1)[1] + 0.05) merged.at(-1)[1] = Math.max(merged.at(-1)[1], span[1])
      else merged.push([...span])
    }
    return merged
  }
}
const lineCrossings = crossingsOf(lines)
const rubberCrossings = crossingsOf(grooves[0])

// 4. Centre line: the followed path, smoothed (closed loop) and resampled every STEP metres
//    from the gantry. Then re-centred twice between the edges found in step 5.

/** Smooths a closed polyline: `passes` passes of the [1 2 1] / 4 kernel. */
function smooth(points, passes) {
  let pts = points
  for (let it = 0; it < passes; it++) {
    pts = pts.map((q, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length]
      const b = pts[(i + 1) % pts.length]
      return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]
    })
  }
  return pts
}

/** Resamples a closed polyline every ~STEP metres, from where it crosses z = 0 under the gantry. */
function resample(points) {
  const n = points.length
  let first = 0
  let frac = 0
  for (let i = 0; i < n; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    if (a[1] < 0 && b[1] >= 0 && Math.abs(a[0]) < 20) {
      first = i
      frac = -a[1] / (b[1] - a[1])
      break
    }
  }
  const a0 = points[first]
  const b0 = points[(first + 1) % n]
  const ring = [[a0[0] + (b0[0] - a0[0]) * frac, 0]]
  for (let k = 1; k <= n; k++) ring.push(points[(first + k) % n])
  const cumulative = [0]
  for (let i = 1; i < ring.length; i++) cumulative.push(cumulative[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]))
  const total = cumulative.at(-1)
  const count = Math.round(total / STEP)
  const out = []
  for (let k = 0, i = 0; k < count; k++) {
    const s = (k * total) / count
    while (cumulative[i + 1] < s) i++
    const f = (s - cumulative[i]) / (cumulative[i + 1] - cumulative[i])
    out.push([ring[i][0] + (ring[i + 1][0] - ring[i][0]) * f, ring[i][1] + (ring[i + 1][1] - ring[i][1]) * f])
  }
  return { points: out, length: total }
}

/** Left normals of a closed polyline, from the neighbours of each point. */
const normalsOf = (pts) =>
  pts.map((_, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length]
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]
  })

// 5. Edges. Along each normal the candidates are the painted lines crossed and the end of the
//    asphalt (beyond which nothing counts). The edge is the chain of candidates that runs on the
//    most smoothly around the lap (dynamic programming): a junction, a pit exit or a marking
//    painted on the track does not make it jump; where its line is interrupted, it is
//    interpolated.

/**
 * Distances to the candidate edges from (x, z) along (nx, nz), nearest first, none closer than
 * `inside` (the rubber is on the track).
 */
function candidates(x, z, nx, nz, inside) {
  // Where the asphalt stops: half a metre of something else (a strip of turf or a drain along
  // the edge) is a candidate; a full metre ends the search.
  const stops = []
  let end = 22
  let off = 0
  for (let t = 0.75; t <= 22; t += 0.25) {
    const k = cell(x + nx * t, z + nz * t)
    if (k < 0 || (Number.isNaN(height[k]) && !lineMask[k])) {
      off += 0.25
      if (off === 0.5) stops.push(t - 0.375)
      if (off >= 1) {
        end = t - 0.875
        break
      }
    } else off = 0
  }
  // The painted lines before the end, exactly: the middle of each.
  const lines = lineCrossings(x, z, nx, nz, 0.75, end + 0.5)
    .filter(([a, b]) => b - a < 1.5 && (a + b) / 2 <= end + 0.3)
    .map(([a, b]) => (a + b) / 2)
  // A stop right behind a line is the same edge.
  const out = lines.concat(stops.filter((t) => !lines.some((l) => Math.abs(t - l) < 0.6))).sort((a, b) => a - b)
  return out.filter((t) => t >= inside)
}

/** The groove1 band across (x, z) along (nx, nz) whose middle is nearest to `near`, or null. */
function rubberBand(x, z, nx, nz, near, from = -15, to = 15) {
  const wide = rubberCrossings(x, z, nx, nz, from, to).filter(([a, b]) => b - a >= 2)
  if (!wide.length) return null
  const mid = ([a, b]) => (a + b) / 2
  return wide.reduce((best, band) => (Math.abs(mid(band) - near) < Math.abs(mid(best) - near) ? band : best))
}

/** The rubber band along the centre line, followed from the grid: [[a, b] | null] per point. */
function rubberAlong(points, normals) {
  let near = 0
  return points.map(([x, z], i) => {
    const band = rubberBand(x, z, normals[i][0], normals[i][1], near)
    if (band) near = (band[0] + band[1]) / 2
    return band
  })
}

/** Whether a painted line runs from (ax, az) to (bx, bz): line pixels all along, ±1 pixel. */
function sameLine(ax, az, bx, bz) {
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)
  for (let s = 0; s <= steps; s++) {
    const k = cell(ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps)
    if (k < 0) return false
    let found = false
    for (let dj = -1; dj <= 1 && !found; dj++) {
      for (let di = -1; di <= 1 && !found; di++) found = lineMask[k + dj * W + di] === 1
    }
    if (!found) return false
  }
  return true
}

/**
 * One edge around the lap: the smoothest chain through the candidates (cands[i] per point, at
 * pos(i, t) on the ground). Following one painted line costs next to nothing, however fast its
 * distance changes (the outside of a hairpin); changing lines costs by the distance jumped.
 */
function chooseEdge(cands, pos) {
  const n = cands.length
  const SPAN = 10 // points an edge may be missing for (40 m)
  const MISSING = 3 // cost per point without an edge
  const RANK = 0.6 // cost per nearer candidate passed over
  const jump = (d, k) => (2 * d * d) / k + 4 * d
  const step = (i, ta, j, tb, k) => {
    if (k === 1) {
      const [ax, az] = pos(i, ta)
      const [bx, bz] = pos(j, tb)
      if (sameLine(ax, az, bx, bz)) return 0.2 * Math.abs(tb - ta)
    }
    return jump(Math.abs(tb - ta), k)
  }
  // Start where the edge is unambiguous: one candidate, the same on the neighbours.
  const start = cands.findIndex((c, i) => {
    if (c.length !== 1 || c[0] < 3 || c[0] > 9) return false
    for (let k = -3; k <= 3; k++) {
      const o = cands[(i + k + n) % n]
      if (o.length !== 1 || Math.abs(o[0] - c[0]) > 0.5) return false
    }
    return true
  })
  if (start < 0) throw new Error('No clean edge to start the chain from')
  const row = (p) => cands[(start + p) % n]
  const cost = [[0]]
  const from = [[null]]
  for (let p = 1; p <= n; p++) {
    const list = p === n ? [row(0)[0]] : row(p)
    cost.push(list.map(() => Infinity))
    from.push(list.map(() => null))
    list.forEach((tb, b) => {
      for (let k = 1; k <= SPAN && p - k >= 0; k++) {
        const prev = p - k === 0 ? [row(0)[0]] : row(p - k)
        prev.forEach((ta, a) => {
          const c = cost[p - k][a] + step((start + p - k) % n, ta, (start + p) % n, tb, k) + MISSING * (k - 1) + (p === n ? 0 : RANK * b)
          if (c < cost[p][b]) {
            cost[p][b] = c
            from[p][b] = [p - k, a]
          }
        })
      }
    })
  }
  const edge = new Float64Array(n).fill(NaN)
  for (let node = [n, 0]; node; node = from[node[0]][node[1]]) {
    const [p, b] = node
    edge[(start + p) % n] = p === n || p === 0 ? row(0)[0] : row(p)[b]
  }
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(edge[i])) continue
    let b = i
    while (Number.isNaN(edge[(b + 1) % n])) b++
    const va = edge[(i - 1 + n) % n]
    const vb = edge[(b + 1) % n]
    for (let k = i; k <= b; k++) edge[k % n] = va + ((vb - va) * (k - i + 1)) / (b - i + 2)
    i = b
  }
  // A single point off the chain (a transverse marking): back in line with its neighbours.
  for (let i = 0; i < n; i++) {
    const a = edge[(i - 1 + n) % n]
    const b = edge[(i + 1) % n]
    if (Math.abs(a - b) < 0.5 && Math.abs(edge[i] - (a + b) / 2) > 0.8) edge[i] = (a + b) / 2
  }
  return edge
}

let centre = resample(smooth(raw, 20)).points
let normals = normalsOf(centre)
let left = null
let right = null
for (let pass = 0; pass < 3; pass++) {
  const along = (sign) => (i, t) => [centre[i][0] + sign * normals[i][0] * t, centre[i][1] + sign * normals[i][1] * t]
  const bands = rubberAlong(centre, normals)
  const RUBBER_ON_LINE = 0.5 // the rubber may run over the edge line by this much
  left = chooseEdge(centre.map(([x, z], i) => candidates(x, z, normals[i][0], normals[i][1], bands[i] ? bands[i][1] - RUBBER_ON_LINE : 1)), along(1))
  right = chooseEdge(centre.map(([x, z], i) => candidates(x, z, -normals[i][0], -normals[i][1], bands[i] ? -bands[i][0] - RUBBER_ON_LINE : 1)), along(-1))
  if (pass === 2) break
  // Re-centre between the edges, smooth over a few metres, resample.
  const moved = centre.map(([x, z], i) => {
    const shift = (left[i] - right[i]) / 2
    return [x + normals[i][0] * shift, z + normals[i][1] * shift]
  })
  centre = resample(smooth(moved, 6)).points
  normals = normalsOf(centre)
}
const count = centre.length
const length = centre.reduce((sum, [x, z], i) => sum + Math.hypot(centre[(i + 1) % count][0] - x, centre[(i + 1) % count][1] - z), 0)
const step = length / count
const rows = centre.map(([x, z], i) => ({ x, z, nx: normals[i][0], nz: normals[i][1], l: left[i], r: right[i] }))

// 6. Heights: the centre and both sides (half a metre in from the edges), camber included.
const sampleHeight = (x, z) => {
  const y = groundAt(x, z)
  if (!Number.isNaN(y)) return y
  for (let r = 0.5; r <= 3; r += 0.5) {
    for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const v = groundAt(x + ox, z + oz)
      if (!Number.isNaN(v)) return v
    }
  }
  return NaN
}
for (const row of rows) {
  row.y = sampleHeight(row.x, row.z)
  row.yl = sampleHeight(row.x + row.nx * (row.l - 0.5), row.z + row.nz * (row.l - 0.5))
  row.yr = sampleHeight(row.x - row.nx * (row.r - 0.5), row.z - row.nz * (row.r - 0.5))
}
for (const key of ['y', 'yl', 'yr']) {
  for (let i = 0; i < count; i++) {
    if (!Number.isNaN(rows[i][key])) continue
    rows[i][key] = rows[(i - 1 + count) % count][key]
  }
}

// 7. Racing line: the rubber the cars have laid down (groove1, a band about 5 m wide), followed
//    by its middle and smoothed. Where the band is missing or broken by markings, the smoothing
//    carries the line on. It stays MARGIN inside the edges.

/** Middle of the groove1 band across point i, the one nearest to `near`; null if none. */
function grooveCentre(i, near) {
  const { x, z, nx, nz, l, r } = rows[i]
  const band = rubberBand(x, z, nx, nz, near, -r - 1, l + 1)
  return band ? (band[0] + band[1]) / 2 : null
}
const target = new Float64Array(count)
const weight = new Float64Array(count)
{
  let near = 0
  for (let i = 0; i < count; i++) {
    const g = grooveCentre(i, near)
    if (g === null) continue
    target[i] = g
    weight[i] = 1
    near = g
  }
}
// Least squares: Σ weight (o − target)² + SMOOTHNESS Σ |p₋₁ − 2p + p₊₁|², p = centre + normal·o.
// Projected Gauss–Seidel: each offset in turn goes to its exact minimum, within the edges.
const SMOOTHNESS = 12
const offset = Float64Array.from(target)
const at = (i) => (i + count) % count
const px = (i) => rows[at(i)].x + rows[at(i)].nx * offset[at(i)]
const pz = (i) => rows[at(i)].z + rows[at(i)].nz * offset[at(i)]
for (let it = 0; it < 4000; it++) {
  let change = 0
  for (let i = 0; i < count; i++) {
    const { nx, nz } = rows[i]
    // Second differences at i − 1, i, i + 1 without offset i's own term, and that term's factor.
    const o = offset[i]
    let num = weight[i] * target[i]
    for (const [j, c] of [[i - 1, 1], [i, -2], [i + 1, 1]]) {
      const dx = px(j - 1) - 2 * px(j) + px(j + 1) - c * nx * o
      const dz = pz(j - 1) - 2 * pz(j) + pz(j + 1) - c * nz * o
      num -= SMOOTHNESS * c * (dx * nx + dz * nz)
    }
    const value = Math.max(-(rows[i].r - MARGIN), Math.min(rows[i].l - MARGIN, num / (weight[i] + 6 * SMOOTHNESS)))
    change = Math.max(change, Math.abs(value - o))
    offset[i] = value
  }
  if (change < 1e-5) break
}

// 8. Checks: the racing line stays on the asphalt; the edges are plausible.
const offTrack = []
for (let i = 0; i < count; i++) {
  const k = cell(px(i), pz(i))
  if (k < 0 || (Number.isNaN(height[k]) && !lineMask[k])) offTrack.push(i)
}
const widths = rows.map((r) => r.l + r.r)
const grooveRows = weight.reduce((s, w) => s + w, 0)
console.log(`lap ${length.toFixed(0)} m, ${count} points, width ${Math.min(...widths).toFixed(1)}–${Math.max(...widths).toFixed(1)} m`)
console.log(`racing line: rubber found on ${grooveRows} / ${count} points, ${offTrack.length} points off the asphalt ${offTrack.length ? JSON.stringify(offTrack.slice(0, 40)) : ''}`)

if (process.env.TRACK_DEBUG) {
  writeFileSync(process.env.TRACK_DEBUG + '.rows.json', JSON.stringify(rows.map((r, i) => [r.x, r.z, r.nx, r.nz, r.l, r.r, offset[i], weight[i] ? target[i] : null])))
  // Cross-sections, right to left, every 0.25 m from -20 to +20: L line, . off track,
  // 1 / 2 / c / 3 rubber (groove1, groove2, groove_custom, groove3), - bare asphalt.
  const sections = rows.map((r) => {
    let out = ''
    for (let o = -20; o <= 20; o += 0.25) {
      const k = cell(r.x + r.nx * o, r.z + r.nz * o)
      const g = k < 0 ? 0 : grooveMask[k]
      out += k >= 0 && lineMask[k] ? 'L' : k < 0 || Number.isNaN(height[k]) ? '.' : g & 1 ? '1' : g & 2 ? '2' : g & 8 ? 'c' : g & 4 ? '3' : '-'
    }
    return out
  })
  writeFileSync(process.env.TRACK_DEBUG + '.sections.json', JSON.stringify(sections))
}

const round = (v) => Math.round(v * 100) / 100
const data = {
  source: 'Circuit de Spa-Francorchamps 2022 layout, Dave Love, CC-BY 4.0 (see CREDITS.md)',
  generator: 'scripts/extract-track.mjs',
  frame: 'grid frame: origin under the start lights, metres, Y up, race towards +Z at the grid',
  columns: ['x', 'y', 'z', 'left', 'right', 'yLeft', 'yRight', 'racingOffset'],
  step: round(step),
  length: round(length),
  points: rows.map((r, i) => [r.x, r.y, r.z, r.l, r.r, r.yl, r.yr, offset[i]].map(round)),
}
mkdirSync('src/scenes/race/data', { recursive: true })
writeFileSync('src/scenes/race/data/spa-track.json', JSON.stringify(data))
