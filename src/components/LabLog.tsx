import { useState, type ChangeEvent, type FormEvent } from 'react'
import { usePersisted } from '~/lib/store'
import { OPTIONS } from '~/content/options'
import { day, newId, pct, r0, when } from '~/lib/format'

export type LabEntry = {
  id: string
  at: number
  route: string
  hold: number
  g1: number
  g2: number
  n: number
  ok: number
  note: string
  exp?: number // trainer sessions: expected in-game success
}

const ROUTE_NAMES: Record<string, string> = Object.fromEntries([...OPTIONS.map((o) => [o.id, o.name]), ['hand', 'By hand (trainer)']])
const ROUTE_CHOICES = OPTIONS.filter((o) => o.vc !== 'out')

export function useLab() {
  return usePersisted<LabEntry[]>('lab', [])
}

const rate = (e: LabEntry) => (e.exp !== undefined ? e.exp : e.n ? e.ok / e.n : 0)

export function BestBatchKpi() {
  const [lab] = useLab()
  const best = lab.filter((e) => e.exp === undefined && e.n >= 20).sort((x, y) => y.ok / y.n - x.ok / x.n || y.n - x.n)[0]
  return (
    <div className="kpi">
      <b>{best ? `${best.ok}/${best.n}` : 'None yet'}</b>
      <span>best batch</span>
    </div>
  )
}

export function WindowKpi() {
  const [lab] = useLab()
  const clean = lab.filter((e) => e.exp === undefined && e.n >= 10 && e.ok === e.n)
  const lo = clean.length ? Math.min(...clean.map((e) => e.g1)) : null
  const hi = clean.length ? Math.max(...clean.map((e) => e.g1)) : null
  return (
    <div className="kpi">
      <b>{lo === null ? 'Unknown' : lo === hi ? `${lo} ms` : `${lo}–${hi} ms`}</b>
      <span>Dash → Melee gaps that went clean</span>
    </div>
  )
}

const blank = { route: 'zen', hold: '33', g1: '33', g2: '33', n: '20', ok: '', note: '' }

export function LabLog() {
  const [lab, setLab] = useLab()
  const [f, setF] = useState(blank)
  const [msg, setMsg] = useState('')
  const [undo, setUndo] = useState<{ e: LabEntry; i: number } | null>(null)

  const field = (k: keyof typeof blank) => ({
    id: `l-${k}`,
    value: f[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(f.n)
    const ok = Number(f.ok)
    if (!(n > 0) || f.ok === '' || !(ok >= 0) || ok > n) {
      setMsg('Clean DMJs must be between 0 and the number of attempts.')
      return
    }
    setMsg('')
    const entry: LabEntry = {
      id: newId(),
      at: Date.now(),
      route: f.route,
      hold: Number(f.hold) || 0,
      g1: Number(f.g1) || 0,
      g2: Number(f.g2) || 0,
      n,
      ok,
      note: f.note.slice(0, 300),
    }
    setLab((l) => [entry, ...l])
    setF({ ...f, ok: '', note: '' })
  }

  const remove = (id: string) => {
    const i = lab.findIndex((x) => x.id === id)
    if (i < 0) return
    setUndo({ e: lab[i], i })
    setLab((l) => l.filter((x) => x.id !== id))
  }

  // success by Dash -> Melee gap, batches only
  const byGap = new Map<number, { n: number; ok: number }>()
  for (const e of lab) {
    if (e.exp !== undefined) continue
    const v = byGap.get(e.g1) || { n: 0, ok: 0 }
    byGap.set(e.g1, { n: v.n + e.n, ok: v.ok + e.ok })
  }
  const gaps = [...byGap.entries()].sort((x, y) => x[0] - y[0])

  return (
    <section className="band alt" id="lab">
      <div className="wrap">
        <div className="head">
          <h2>Test log</h2>
          <p className="sub">
            Optional. Once a script runs, try one gap setting 20 times and write down how many DMJs worked. The chart shows which settings never miss: that’s how you find the shortest timing that still lands every time.
          </p>
        </div>
        <div className="lab">
          <div>
            <h3>How to use it</h3>
            <ol className="steps">
              <li>Get the Atropian Blade, pick a flat spot, and note how far ten good DMJs carry you.</li>
              <li>Start at 33 ms between presses (two frames), Jump held 200 ms. Do 20 tries, log the clean count.</li>
              <li>Step Dash → Melee from 17 to 67 ms in about 8 ms steps, 20 tries each; then Melee → Jump the same way.</li>
              <li>Pick the whole-frame gap (16.7, 33.3 or 50 ms) nearest the middle of what went 20/20.</li>
              <li>Stress it in boss fights and frame dips, then do 100 in a row. 100/100 caps misses at about 3 per 100.</li>
            </ol>
            <form className="f" onSubmit={submit}>
              <label className="wide" htmlFor="l-route">
                Route
                <select {...field('route')}>
                  {ROUTE_CHOICES.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="l-hold">
                Hold ms
                <input type="number" min={0} max={500} inputMode="numeric" {...field('hold')} />
              </label>
              <label htmlFor="l-g1">
                D→M ms
                <input type="number" min={0} max={500} inputMode="numeric" {...field('g1')} />
              </label>
              <label htmlFor="l-g2">
                M→J ms
                <input type="number" min={0} max={500} inputMode="numeric" {...field('g2')} />
              </label>
              <label htmlFor="l-n">
                Attempts
                <input type="number" min={1} max={10000} inputMode="numeric" {...field('n')} />
              </label>
              <label htmlFor="l-ok">
                Clean DMJs
                <input type="number" min={0} max={10000} inputMode="numeric" {...field('ok')} />
              </label>
              <label className="wide" htmlFor="l-note">
                Note
                <input type="text" placeholder="Where, frame dips, what failed" {...field('note')} />
              </label>
              <button className="pri" type="submit">
                Log batch
              </button>
              {msg && <p className="err wide">{msg}</p>}
            </form>
          </div>
          <div>
            <h3>Clean rate by Dash → Melee gap</h3>
            {gaps.length ? (
              gaps.map(([g, v]) => (
                <div key={g} className="srow">
                  <span>{g} ms</span>
                  <span className="sb">
                    <i className={v.ok === v.n ? 'g' : 't'} style={{ width: `${((v.ok / v.n) * 100).toFixed(1)}%` }} />
                  </span>
                  <span>
                    {v.ok}/{v.n}
                  </span>
                </div>
              ))
            ) : (
              <p className="empty">No batches yet. Log the first sweep step and the chart starts here.</p>
            )}
            <h3 style={{ marginTop: 22 }}>All batches</h3>
            {lab.length ? (
              <div className="scroll">
                <table className="stack">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Route</th>
                      <th>Hold · D→M · M→J</th>
                      <th>Result</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {lab.slice(0, 200).map((e) => (
                      <tr key={e.id}>
                        <td title={when(e.at)}>{day(e.at)}</td>
                        <td>
                          {ROUTE_NAMES[e.route] || e.route}
                          {e.note && <span className="small block">{e.note}</span>}
                        </td>
                        <td>
                          {e.hold ? `${r0(e.hold)} · ` : ''}
                          {r0(e.g1)} · {r0(e.g2)} ms
                        </td>
                        <td>{e.exp !== undefined ? `${e.n} rolls · ${pct(e.exp)} expected` : `${e.ok}/${e.n} (${pct(rate(e))})`}</td>
                        <td>
                          <button type="button" className="del" onClick={() => remove(e.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {undo && (
              <p className="undo">
                Deleted.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLab((l) => {
                      const c = [...l]
                      c.splice(Math.min(undo.i, c.length), 0, undo.e)
                      return c
                    })
                    setUndo(null)
                  }}
                >
                  Undo
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
