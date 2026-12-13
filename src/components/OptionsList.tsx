import { useEffect, useState } from 'react'
import { usePersisted } from '~/lib/store'
import { CATS, OPTIONS, type Option } from '~/content/options'

const STATUSES = ['Not started', 'Researching', 'Chosen', 'Ordered', 'Building', 'Testing', 'Works', 'Dropped']
type Track = Record<string, { status?: string; note?: string }>

function Pips({ n }: { n: number }) {
  return (
    <span className="pips" role="img" aria-label={`${n} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= n ? 'on' : ''} />
      ))}
    </span>
  )
}

function NoteInput({ id, value, onSave }: { id: string; value: string; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <input
      id={id}
      type="text"
      value={draft}
      placeholder="Your note"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onSave(draft.slice(0, 300))}
    />
  )
}

function Row({ o, track, setTrack }: { o: Option; track: Track; setTrack: (fn: (t: Track) => Track) => void }) {
  const t = track[o.id] || {}
  const status = t.status || (o.dropped ? 'Dropped' : 'Not started')
  const save = (patch: { status?: string; note?: string }) => setTrack((all) => ({ ...all, [o.id]: { ...all[o.id], ...patch } }))
  return (
    <details className={o.vc === 'out' ? 'rt out' : 'rt'} id={`r-${o.id}`}>
      <summary>
        <span className="rn">{o.name}</span>
        <span className={`v v-${o.vc}`}>{o.vt}</span>
        <span className="rc">{o.dropped ?? o.costT}</span>
        <span className="rs">{status !== 'Not started' && status !== 'Dropped' ? status : ''}</span>
      </summary>
      <div className="rb">
        {o.dropped && (
          <p className="why">
            <b>Dropped:</b> {o.dropped}
          </p>
        )}
        <p className="sum">{o.sum}</p>
        <dl className="kv">
          <div>
            <dt>Timing</dt>
            <dd>{o.timing}</dd>
          </div>
          <div>
            <dt>PS5 games</dt>
            <dd>{o.ps5}</dd>
          </div>
          <div>
            <dt>Keeps</dt>
            <dd>{o.keeps}</dd>
          </div>
          <div>
            <dt>First DMJ</dt>
            <dd>{o.time}</dd>
          </div>
          <div>
            <dt>Effort</dt>
            <dd>
              <Pips n={o.effort} />
            </dd>
          </div>
        </dl>
        <p>
          <b>How it fires:</b> {o.how}
        </p>
        <p>
          <b>Catch:</b> {o.risk}
        </p>
        <div className="ctl">
          <label htmlFor={`st-${o.id}`}>
            Status
            <select id={`st-${o.id}`} value={status} onChange={(e) => save({ status: e.target.value })}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label htmlFor={`nt-${o.id}`}>
            Note
            <NoteInput id={`nt-${o.id}`} value={t.note || ''} onSave={(note) => save({ note })} />
          </label>
        </div>
        {o.src.length > 0 && (
          <ul className="src">
            {o.src.map((s) => (
              <li key={s.u}>
                <a href={s.u} rel="noopener">
                  {s.t}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}

export function OptionsList() {
  const [track, setTrack] = usePersisted<Track>('routes', {})
  return (
    <section className="band alt" id="routes">
      <div className="wrap">
        <div className="head">
          <h2>Every route, by category</h2>
          <p className="sub">
            {OPTIONS.filter((o) => o.vc !== 'out').length} live routes and {OPTIONS.filter((o) => o.vc === 'out').length} dropped or ruled out, with
            the reason. Open a row for how it works, the catch and its sources; the status and note are yours.
          </p>
        </div>
        <nav className="chips" aria-label="Categories">
          {CATS.map((c) => (
            <a key={c.id} href={`#cat-${c.id}`}>
              {c.name}
              <span>{OPTIONS.filter((o) => o.cat === c.id).length}</span>
            </a>
          ))}
        </nav>
        {CATS.map((c) => (
          <section key={c.id} className="cat" id={`cat-${c.id}`}>
            <h3>{c.name}</h3>
            <p className="small">{c.def}</p>
            {OPTIONS.filter((o) => o.cat === c.id).map((o) => (
              <Row key={o.id} o={o} track={track} setTrack={setTrack} />
            ))}
          </section>
        ))}
      </div>
    </section>
  )
}
