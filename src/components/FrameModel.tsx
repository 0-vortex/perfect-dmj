import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useModel } from '~/lib/model'
import { PRESETS, band, presses, simulate, type Model } from '~/lib/timing'
import { pct, r0 } from '~/lib/format'

const BUCKETS = ['same frame', '1 frame', '2 frames', '3 frames', '4+ frames']
const LANES = [
  { name: 'Dash', color: '#43d1c1' },
  { name: 'Melee', color: '#eef6f4' },
  { name: 'Jump', color: '#ff5a36' },
]

function Dist({ h, cnt, a, b }: { h: number[]; cnt: number; a: number; b: number }) {
  return (
    <>
      {BUCKETS.map((label, i) => {
        const v = cnt ? h[i] / cnt : 0
        const inside = i >= a && i <= b && (i < 4 || b >= 4)
        return (
          <div key={label} className={inside ? 'row in' : 'row'}>
            <span>{label}</span>
            <i style={{ width: `${Math.max(v * 100, v ? 1.5 : 0)}%` }} />
            <span>{v ? pct(v) : '0%'}</span>
          </div>
        )
      })}
    </>
  )
}

function useWidth(ref: RefObject<Element | null>, fallback: number) {
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.max(300, el.clientWidth || fallback)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, fallback])
  return w
}

const num = (v: string) => (v === '' || !Number.isFinite(Number(v)) ? null : Number(v))

export function FrameModel() {
  const { model: P, setModel } = useModel()
  const [phase, setPhase] = useState({ ph: 0.37, ps: 0.5 })
  const svgRef = useRef<SVGSVGElement>(null)
  const W = useWidth(svgRef, 640)
  const r = useMemo(() => simulate(P), [P])

  const set = (patch: Partial<Model>) =>
    setModel((prev) => {
      const n = { ...P, ...prev, ...patch }
      if (n.w1b < n.w1a) n.w1b = n.w1a
      if (n.w2b < n.w2a) n.w2b = n.w2a
      return n
    })

  const H = 230
  const F = 1000 / P.fps
  const ph = phase.ph * F
  const f = presses(P, ph, phase.ps * P.rep)
  const start = -F * 0.6
  const end = Math.max(P.g1 + P.g2 + P.hold + F * 0.5, F * 5.5)
  const L = W < 480 ? 54 : 70
  const top = 34
  const X = (t: number) => L + ((t - start) / (end - start)) * (W - 8 - L)
  const base = f[0].k
  const frames: { k: number; xs: number; xe: number }[] = []
  for (let k = Math.ceil((start - ph) / F); ph + k * F <= end; k++) {
    const s = ph + k * F
    frames.push({ k, xs: X(s), xe: X(Math.min(s + F, end)) })
  }
  const a = f[1].k - f[0].k
  const b = f[2].k - f[1].k
  const later = (n: number) => (n <= 0 ? 'on the same frame as the press before' : n === 1 ? '1 frame later' : `${n} frames later`)
  const [l1, h1] = band(P, P.w1a, P.w1b)
  const [l2, h2] = band(P, P.w2a, P.w2b)

  return (
    <section className="panel" aria-labelledby="tlh">
      <h3 id="tlh">Why DMJ is a frame problem</h3>
      <p className="small">
        The game reads the controller once per frame. Each bar is a press; each diamond is the frame where the game sees it. Set the gaps and the
        timing error, and see how often all three land inside the window.
      </p>
      <svg ref={svgRef} id="tl" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Dash, Melee and Jump presses against game frames">
        {frames.map(({ k, xs, xe }) => (
          <g key={k}>
            {(k - base) % 2 === 0 && <rect x={xs} y={top} width={Math.max(0, xe - xs)} height={H - top - 6} fill="#0f4347" />}
            <line x1={xs} x2={xs} y1={top - 4} y2={H - 6} stroke="#2c6a6e" />
            {(xe - xs > 26 || k === base) && (
              <text x={xs + 4} y={top - 10} fill="#9fc8c2" fontSize="12">
                {k === base ? 'frame 0' : `${k - base > 0 ? '+' : ''}${k - base}`}
              </text>
            )}
          </g>
        ))}
        {f.map((o, i) => {
          const y = top + 16 + i * 60
          const x0 = X(o.x)
          const x1 = X(o.x + P.hold)
          const cx = X(o.s)
          return (
            <g key={LANES[i].name}>
              <text x={6} y={y + 18} fill="#d6ece8" fontSize="14" fontWeight="600">
                {LANES[i].name}
              </text>
              <rect x={x0} y={y} width={Math.max(2, x1 - x0)} height={26} rx={5} fill={LANES[i].color} opacity={0.92} />
              {o.seen ? (
                <path d={`M${cx} ${y + 3} l10 10 l-10 10 l-10 -10z`} fill="#ffffff" stroke="#062022" strokeWidth={2.5} />
              ) : (
                <text x={x1 + 8} y={y + 18} fill="#ffb3a1" fontSize="13" fontWeight="600">
                  missed: too short
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <div className="tlrow">
        <p id="tlcap">
          This alignment: Melee lands {later(a)}, Jump {later(b)}.
        </p>
        <button type="button" onClick={() => setPhase({ ph: Math.random(), ps: Math.random() })}>
          Shift frame alignment
        </button>
      </div>
      <div className="res">
        <div>
          <div className="big">
            <b>{pct(r.ok)}</b>
            <span>of tries land a clean DMJ in the window</span>
          </div>
          <div className="trio">
            <div>
              <b>{pct(r.seen)}</b>
              <span>all three seen</span>
            </div>
            <div>
              <b>{pct(r.sep)}</b>
              <span>three separate frames</span>
            </div>
          </div>
        </div>
        <div className="dist">
          <h4>Melee lands after Dash</h4>
          <Dist h={r.dm} cnt={r.cnt} a={P.w1a} b={P.w1b} />
          <h4 style={{ marginTop: 8 }}>Jump lands after Melee</h4>
          <Dist h={r.mj} cnt={r.cnt} a={P.w2a} b={P.w2b} />
        </div>
      </div>
      <p id="floor">
        {h1 > l1 && h2 > l2
          ? `At ${P.fps} fps one frame is ${F.toFixed(1)} ms. With this window, any Dash → Melee gap from ${r0(l1)} to ${r0(h1)} ms and any Melee → Jump gap from ${r0(l2)} to ${r0(h2)} ms always lands inside it, whatever the frame alignment.`
          : `At ${P.fps} fps no gap is always safe with this window: even an identical sequence lands only part of the time.`}
      </p>
      <div className="presets" role="group" aria-label="Presets">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" onClick={() => set(p.set)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="ctrls">
        <label htmlFor="c-g1">
          Dash → Melee gap <output>{P.g1} ms</output>
          <input type="range" id="c-g1" min={0} max={100} value={P.g1} onChange={(e) => set({ g1: Number(e.target.value) })} />
        </label>
        <label htmlFor="c-g2">
          Melee → Jump gap <output>{P.g2} ms</output>
          <input type="range" id="c-g2" min={0} max={100} value={P.g2} onChange={(e) => set({ g2: Number(e.target.value) })} />
        </label>
        <label htmlFor="c-jit">
          Timing error per press <output>±{P.jit} ms</output>
          <input type="range" id="c-jit" min={0} max={25} value={P.jit} onChange={(e) => set({ jit: Number(e.target.value) })} />
        </label>
      </div>
      <details>
        <summary>Window, hold and frame rate</summary>
        <p className="small">Accepted frames between presses. Nobody has published these; 1–3 is a placeholder until your sweep finds them.</p>
        <div className="win">
          {(
            [
              ['w1a', 'Melee after Dash, min'],
              ['w1b', 'Melee after Dash, max'],
              ['w2a', 'Jump after Melee, min'],
              ['w2b', 'Jump after Melee, max'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} htmlFor={`c-${k}`}>
              {label}
              <input
                type="number"
                id={`c-${k}`}
                min={0}
                max={10}
                value={P[k]}
                onChange={(e) => {
                  const v = num(e.target.value)
                  if (v !== null) set({ [k]: v })
                }}
              />
            </label>
          ))}
        </div>
        <div className="ctrls">
          <label htmlFor="c-hold">
            Hold per press <output>{P.hold} ms</output>
            <input type="range" id="c-hold" min={4} max={80} value={P.hold} onChange={(e) => set({ hold: Number(e.target.value) })} />
          </label>
          <label htmlFor="c-fps">
            Game frame rate
            <select id="c-fps" value={P.fps} onChange={(e) => set({ fps: Number(e.target.value) })}>
              <option value={60}>60 fps (Returnal, base PS5)</option>
              <option value={50}>50 fps (a dip)</option>
              <option value={30}>30 fps</option>
            </select>
          </label>
          <label htmlFor="c-rep">
            Controller report interval
            <select id="c-rep" value={P.rep} onChange={(e) => set({ rep: Number(e.target.value) })}>
              <option value={1}>1 ms</option>
              <option value={2}>2 ms</option>
              <option value={4}>4 ms (DualSense USB)</option>
              <option value={8}>8 ms</option>
            </select>
          </label>
        </div>
        <p className="small">
          Model: the game reads the newest controller state once per frame, at a moment no device can see; presses reach the console on the
          controller’s report grid. 20,000 alignments per setting.
        </p>
      </details>
    </section>
  )
}
