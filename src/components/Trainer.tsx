import { useEffect, useRef, useState } from 'react'
import { useModel } from '~/lib/model'
import { usePersisted } from '~/lib/store'
import { band, frameChance } from '~/lib/timing'
import { newId, pct, r0 } from '~/lib/format'
import { useLab } from './LabLog'

const NAMES = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'PS', 'Touchpad']

type Attempt = { n: number; g1?: number; g2?: number; err?: string }
type Map3 = { d: number; m: number; j: number }
type Cur = { d: number; m: number | null; j: number | null }

const median = (v: number[]) => {
  if (!v.length) return null
  const s = [...v].sort((x, y) => x - y)
  const h = s.length >> 1
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2
}
const spread = (v: number[]) => {
  if (v.length < 2) return null
  const m = v.reduce((x, y) => x + y, 0) / v.length
  return Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / (v.length - 1))
}

export function Trainer() {
  const { model: P } = useModel()
  const [map, setMap] = usePersisted<Map3>('map', { d: 5, m: 2, j: 4 })
  const [setup, setSetup] = usePersisted<string>('setup', 'DualSense · R1 / Square / L1')
  const [, setLab] = useLab()
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [pad, setPad] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [copied, setCopied] = useState('Copy summary')

  const mapRef = useRef(map)
  mapRef.current = map
  const num = useRef(0)

  useEffect(() => {
    let cur: Cur | null = null
    const prev: boolean[] = []
    const last: Record<number, number> = {}
    let padId = ''

    const record = (c: Cur) => {
      const m = mapRef.current
      const lm = last[m.m]
      const a: Attempt = { n: ++num.current }
      if (c.m === null) {
        a.err =
          lm !== undefined && lm < c.d && c.d - lm < 150
            ? 'Melee came before Dash'
            : lm !== undefined && c.j !== null && lm > c.j && lm - c.j < 150
              ? 'Jump came before Melee'
              : 'No melee in this attempt'
      } else if (c.j === null) a.err = 'No jump in this attempt'
      else {
        a.g1 = c.m - c.d
        a.g2 = c.j - c.m
      }
      setAttempts((l) => [a, ...l].slice(0, 300))
    }
    const finish = () => {
      const c = cur
      cur = null
      if (!c) return
      if (c.m === null && c.j !== null) setTimeout(() => record(c), 150)
      else record(c)
    }
    const press = (i: number, t: number) => {
      const m = mapRef.current
      last[i] = t
      if (i === m.d) {
        if (cur) finish()
        cur = { d: t, m: null, j: null }
      } else if (i === m.m) {
        if (cur && cur.m === null && cur.j === null) cur.m = t
      } else if (i === m.j) {
        if (cur && cur.j === null) {
          cur.j = t
          finish()
        }
      }
    }
    const poll = () => {
      let pads: (Gamepad | null)[] | null = null
      try {
        pads = navigator.getGamepads ? navigator.getGamepads() : null
      } catch {
        pads = null
      }
      if (!pads) {
        setBlocked(true)
        return
      }
      const gp = pads.find((p): p is Gamepad => !!p && p.connected)
      if (!gp) {
        if (padId) setPad((padId = ''))
        return
      }
      if (gp.id !== padId) setPad((padId = gp.id))
      const t = gp.timestamp || performance.now()
      const m = mapRef.current
      const rank = (i: number) => (i === m.d ? 0 : i === m.m ? 1 : i === m.j ? 2 : 3)
      const fresh: number[] = []
      gp.buttons.forEach((b, i) => {
        const p = b.pressed || b.value > 0.5
        if (p && !prev[i]) fresh.push(i)
        prev[i] = p
      })
      fresh.sort((x, y) => rank(x) - rank(y)).forEach((i) => press(i, t))
      if (cur && performance.now() - cur.d > 450) finish()
    }
    const id = setInterval(poll, 2)
    return () => clearInterval(id)
  }, [])

  const F = 1000 / P.fps
  const [l1, h1] = band(P, P.w1a, P.w1b)
  const [l2, h2] = band(P, P.w2a, P.w2b)
  const ok = attempts.filter((a): a is Required<Attempt> => a.g1 !== undefined && a.g2 !== undefined)
  const v1 = ok.map((a) => a.g1)
  const v2 = ok.map((a) => a.g2)
  const n = attempts.length
  const inBand = ok.filter((a) => a.g1 >= l1 && a.g1 < h1 && a.g2 >= l2 && a.g2 < h2).length
  const expected = n ? ok.reduce((x, a) => x + frameChance(P, a.g1, a.g2), 0) / n : 0
  const m1 = median(v1)
  const m2 = median(v2)
  const s1 = spread(v1)
  const s2 = spread(v2)
  const fm = (m: number | null, s: number | null) => (m === null ? '–' : `${r0(m)}${s === null ? '' : ` ±${r0(s)}`} ms`)
  const hint = (g: number, lo: number, hi: number) => (g < lo ? 'too fast' : g >= hi ? 'too slow' : 'in the safe band')
  const lastA = attempts[0]
  const mx = Math.max(90, (h1 + h2) * 1.25)
  const summary = `DMJ trainer · ${setup} · ${n} attempts · Dash→Melee ${fm(m1, s1)} · Melee→Jump ${fm(m2, s2)} · ${n ? pct(inBand / n) : '–'} in safe band · ${n ? pct(expected) : '–'} expected in game (window ${P.w1a}–${P.w1b} / ${P.w2a}–${P.w2b} frames at ${P.fps} fps)`

  return (
    <section className="band" id="trainer">
      <div className="wrap">
        <div className="head">
          <h2>Hand baseline</h2>
          <p className="sub">
            Optional: put a number on your manual DMJ today, so the script has something to beat. Plug a controller into this computer, press a
            button, and do your usual DMJ; each try is timed to the millisecond and placed on the game’s frame grid.
          </p>
        </div>
        <div className="tgrid">
          <div>
            <p id="t-status" aria-live="polite">
              {blocked
                ? 'This browser is not giving the page controller access. Try Safari or Chrome with this tab in front.'
                : pad
                  ? `Connected: ${pad}`
                  : 'No controller yet: connect it by cable or Bluetooth, then press any button.'}
            </p>
            <div className="maps">
              {(
                [
                  ['d', 'Dash'],
                  ['m', 'Melee'],
                  ['j', 'Jump'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} htmlFor={`map-${k}`}>
                  {label}
                  <select id={`map-${k}`} value={map[k]} onChange={(e) => setMap({ ...map, [k]: Number(e.target.value) })}>
                    {NAMES.map((name, i) => (
                      <option key={name} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label htmlFor="t-setup">
                Setup label
                <input id="t-setup" type="text" value={setup} onChange={(e) => setSetup(e.target.value.slice(0, 120))} />
              </label>
            </div>
            <p className="small">
              {h1 > l1 && h2 > l2
                ? `Safe bands at ${P.fps} fps for the window set in the model: Dash → Melee ${r0(l1)}–${r0(h1)} ms, Melee → Jump ${r0(l2)}–${r0(h2)} ms.`
                : 'No safe band with the current window.'}
            </p>
            <div id="t-last" aria-live="polite">
              {!lastA ? (
                <p className="empty wide">Waiting for your first try.</p>
              ) : lastA.err ? (
                <p className="lastbad">
                  #{lastA.n}: {lastA.err}
                </p>
              ) : (
                <>
                  <div className="gap">
                    <b>{r0(lastA.g1!)} ms</b>
                    <span>
                      Dash → Melee · {(lastA.g1! / F).toFixed(1)} frames · {hint(lastA.g1!, l1, h1)}
                    </span>
                  </div>
                  <div className="gap">
                    <b>{r0(lastA.g2!)} ms</b>
                    <span>
                      Melee → Jump · {(lastA.g2! / F).toFixed(1)} frames · {hint(lastA.g2!, l2, h2)}
                    </span>
                  </div>
                  <div className="gap hot">
                    <b>{pct(frameChance(P, lastA.g1!, lastA.g2!))}</b>
                    <span>chance this exact try lands in game</span>
                  </div>
                </>
              )}
            </div>
            <div id="t-stats">
              <div>
                <b>{n}</b>
                <span>attempts</span>
              </div>
              <div>
                <b>{n ? pct(inBand / n) : '–'}</b>
                <span>both gaps in the safe band</span>
              </div>
              <div>
                <b>{fm(m1, s1)}</b>
                <span>Dash → Melee, median ± spread</span>
              </div>
              <div>
                <b>{fm(m2, s2)}</b>
                <span>Melee → Jump, median ± spread</span>
              </div>
              <div>
                <b>{n ? pct(expected) : '–'}</b>
                <span>expected in-game success</span>
              </div>
            </div>
            <div className="tbtns">
              <button
                type="button"
                className="pri"
                disabled={!n}
                onClick={() =>
                  setLab((l) => [
                    { id: newId(), at: Date.now(), route: 'hand', hold: 0, g1: r0(m1 ?? 0), g2: r0(m2 ?? 0), n, ok: inBand, note: setup, exp: expected },
                    ...l,
                  ])
                }
              >
                Save session to the lab
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(summary)
                    setCopied('Copied')
                  } catch {
                    setCopied('Copy blocked')
                  }
                  setTimeout(() => setCopied('Copy summary'), 2000)
                }}
              >
                {copied}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAttempts([])
                  num.current = 0
                }}
              >
                New session
              </button>
            </div>
            <p className="small">Times are measured on the computer, not the PS5, so they show how consistent your fingers are.</p>
          </div>
          <div>
            <h3>Attempts</h3>
            <p className="legend">
              <span>Teal: Dash → Melee</span>
              <span>Orange: Melee → Jump</span>
              <span>Right: chance in game</span>
            </p>
            <ul id="t-list">
              {attempts.length === 0 && <li className="empty">Tries show up here.</li>}
              {attempts.slice(0, 60).map((a) =>
                a.err ? (
                  <li key={a.n} className="bad">
                    <span>#{a.n}</span>
                    <span>{a.err}</span>
                  </li>
                ) : (
                  <li key={a.n}>
                    <span>#{a.n}</span>
                    <span className="bars">
                      <i className="b1" style={{ width: `${Math.min(100, (a.g1! / mx) * 100).toFixed(1)}%` }} />
                      <i className="b2" style={{ width: `${Math.min(100, (a.g2! / mx) * 100).toFixed(1)}%` }} />
                    </span>
                    <span>
                      {r0(a.g1!)} · {r0(a.g2!)} ms
                    </span>
                    <span>{pct(frameChance(P, a.g1!, a.g2!))}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
