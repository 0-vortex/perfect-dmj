import { useState } from 'react'
import { usePersisted } from '~/lib/store'
import { LADDER, PLANS, PLAN_SUB } from '~/content/plan'
import { CODE } from '~/content/code'
import { OPTIONS } from '~/content/options'

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState('Copy')
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setLabel('Copied')
        } catch {
          setLabel('Select and copy')
        }
        setTimeout(() => setLabel('Copy'), 2000)
      }}
    >
      {label}
    </button>
  )
}

export function Plans() {
  const [steps, setSteps] = usePersisted<Record<string, boolean>>('steps', {})
  const [choice, setChoice] = usePersisted<string>('choice', '')
  const maxH = 35

  return (
    <section className="band" id="plan">
      <div className="wrap">
        <div className="head">
          <h2>The fastest routes</h2>
          <p className="sub">{PLAN_SUB}</p>
        </div>
        <div className="plans">
          {PLANS.map((p, i) => (
            <article key={p.tag} className={i === 0 ? 'plan a' : 'plan'}>
              <span className="tag">{p.tag}</span>
              <h3>{p.title}</h3>
              <p>{p.why}</p>
              <div className="meta">
                <span>
                  <b>Cost</b> {p.cost}
                </span>
                <span>
                  <b>Time</b> {p.time}
                </span>
                <a href={`#r-${p.route}`}>Details</a>
              </div>
              <ul className="steps">
                {p.steps.map((s) => (
                  <li key={s.id} className={steps[s.id] ? 'done' : ''}>
                    <label htmlFor={`sp-${s.id}`}>
                      <input
                        type="checkbox"
                        id={`sp-${s.id}`}
                        checked={!!steps[s.id]}
                        onChange={(e) => setSteps((d) => ({ ...d, [s.id]: e.target.checked }))}
                      />
                      <span>{s.t}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {p.note && <p className="small">{p.note}</p>}
            </article>
          ))}
        </div>

        <h3 style={{ marginTop: 32 }}>Your hands-on time to a working DMJ</h3>
        <div className="ladder">
          {LADDER.map((l) => (
            <a key={l.name} href={`#r-${l.route}`} className="lrow">
              <span>{l.name}</span>
              <span className="lb">
                <i className={l.h === null ? 'open' : ''} style={{ width: l.h === null ? '100%' : `${Math.max(3, (l.h / maxH) * 100)}%` }} />
              </span>
              <span>{l.label}</span>
            </a>
          ))}
        </div>
        <p className="small">Estimates of your own hours, not counting delivery; the DIY figure is from the research.</p>

        <form className="choose" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="choice">
            Route you're committing to
            <select id="choice" value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="">Not decided</option>
              {OPTIONS.filter((o) => o.vc !== 'out').map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        </form>

        <details className="codes">
          <summary>Starter code</summary>
          {CODE.map((c) => (
            <section key={c.title} className="code">
              <header>
                <b>{c.title}</b>
                <CopyButton text={c.code} />
              </header>
              <p>{c.note}</p>
              <pre>
                <code>{c.code}</code>
              </pre>
            </section>
          ))}
        </details>
      </div>
    </section>
  )
}
