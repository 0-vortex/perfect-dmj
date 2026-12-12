// Frame math for a three-press sequence read once per game frame.

export type Model = {
  fps: number
  rep: number // controller report interval, ms
  hold: number // how long each press is held, ms
  g1: number // dash -> melee gap, ms
  g2: number // melee -> jump gap, ms
  jit: number // random timing error per press, ± ms
  w1a: number // accepted frames, melee after dash
  w1b: number
  w2a: number // accepted frames, jump after melee
  w2b: number
}

export const DEFAULT_MODEL: Model = { fps: 60, rep: 4, hold: 33, g1: 33, g2: 33, jit: 0, w1a: 1, w1b: 3, w2a: 1, w2b: 3 }

export const PRESETS: { id: string; label: string; set: Partial<Model> }[] = [
  { id: 'recipe', label: 'Macro recipe, 33 ms', set: { hold: 33, g1: 33, g2: 33, jit: 0 } },
  { id: 'floor', label: 'Macro floor, 25 ms', set: { hold: 28, g1: 25, g2: 25, jit: 0 } },
  { id: 'wifi', label: 'Macro over Wi-Fi', set: { hold: 33, g1: 33, g2: 33, jit: 8 } },
  { id: 'swipe', label: 'Swipe, 17 mm at 0.5 m/s', set: { hold: 40, g1: 34, g2: 34, jit: 4 } },
  { id: 'roll', label: 'Finger roll', set: { hold: 60, g1: 40, g2: 40, jit: 14 } },
  { id: 'mash', label: 'All at once', set: { hold: 40, g1: 0, g2: 0, jit: 4 } },
]

const qz = (x: number, o: number, r: number) => o + Math.ceil((x - o) / r) * r

export type Press = { x: number; k: number; s: number; seen: boolean }

// When each press reaches the console (report grid) and which frame first sees it.
export function presses(p: Model, ph: number, ps: number, jit?: number[]): Press[] {
  const F = 1000 / p.fps
  return [0, p.g1, p.g1 + p.g2].map((t, i) => {
    const x = t + (jit ? jit[i] : 0)
    const d = qz(x, ps, p.rep)
    const u = qz(x + p.hold, ps, p.rep)
    const k = Math.ceil((d - ph) / F)
    const s = ph + k * F
    return { x, k, s, seen: s < u }
  })
}

// Seeded so the prerendered page and the browser compute the same numbers.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type SimResult = { seen: number; sep: number; ok: number; dm: number[]; mj: number[]; cnt: number }

export function simulate(p: Model, n = 20000): SimResult {
  const F = 1000 / p.fps
  const rand = rng(42)
  let seen = 0
  let sep = 0
  let ok = 0
  const dm = [0, 0, 0, 0, 0]
  const mj = [0, 0, 0, 0, 0]
  for (let i = 0; i < n; i++) {
    const ph = rand() * F
    const ps = rand() * p.rep
    const jit = p.jit ? [0, 1, 2].map(() => (rand() * 2 - 1) * p.jit) : undefined
    const f = presses(p, ph, ps, jit)
    if (!(f[0].seen && f[1].seen && f[2].seen)) continue
    seen++
    const a = f[1].k - f[0].k
    const b = f[2].k - f[1].k
    dm[a <= 0 ? 0 : Math.min(a, 4)]++
    mj[b <= 0 ? 0 : Math.min(b, 4)]++
    if (a >= 1 && b >= 1) sep++
    if (a >= p.w1a && a <= p.w1b && b >= p.w2a && b <= p.w2b) ok++
  }
  return { seen: seen / n, sep: sep / n, ok: ok / n, dm, mj, cnt: seen }
}

// Gap range (ms) that always lands inside [a, b] frames, whatever the frame phase.
export function band(p: Model, a: number, b: number): [number, number] {
  const F = 1000 / p.fps
  return [a === 0 ? 0 : a * F + p.rep, b * F - p.rep]
}

// Share of frame and report alignments where these exact gaps land in the window.
export function frameChance(p: Model, g1: number, g2: number): number {
  const F = 1000 / p.fps
  const R = p.rep
  const N = 60
  const M = 4
  const fi = (x: number, ph: number) => Math.ceil((x - ph) / F)
  let ok = 0
  for (let k = 0; k < N; k++) {
    for (let q = 0; q < M; q++) {
      const ph = ((k + 0.5) / N) * F
      const ps = ((q + 0.5) / M) * R
      const d = qz(0, ps, R)
      const m = qz(g1, ps, R)
      const j = qz(g1 + g2, ps, R)
      const a = fi(m, ph) - fi(d, ph)
      const b = fi(j, ph) - fi(m, ph)
      if (a >= p.w1a && a <= p.w1b && b >= p.w2a && b <= p.w2b) ok++
    }
  }
  return ok / (N * M)
}
