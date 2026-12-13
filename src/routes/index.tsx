import { createFileRoute } from '@tanstack/react-router'
import { ModelProvider } from '~/lib/model'
import { usePersisted } from '~/lib/store'
import { FrameModel } from '~/components/FrameModel'
import { StageKpi, Stages } from '~/components/Stages'
import { Plans } from '~/components/Plans'
import { BestBatchKpi, LabLog, WindowKpi } from '~/components/LabLog'
import { Trainer } from '~/components/Trainer'
import { OptionsList } from '~/components/OptionsList'
import { Backup } from '~/components/Backup'
import { FACTS } from '~/content/plan'
import { CATS, OPTIONS, type Src } from '~/content/options'

export const Route = createFileRoute('/')({ component: Home })

function ChoiceKpi() {
  const [choice] = usePersisted<string>('choice', '')
  const o = OPTIONS.find((x) => x.id === choice)
  return (
    <div className="kpi">
      <b>{o ? (o.vt.startsWith('Plan') ? o.vt : 'Chosen') : 'Not chosen'}</b>
      <span>{o ? o.name : 'route you commit to'}</span>
    </div>
  )
}

function sourceGroups() {
  const seen = new Set<string>()
  const keep = (l: Src[]) => l.filter((s) => !seen.has(s.u) && (seen.add(s.u), true))
  const groups = [{ name: 'DMJ, timing and PS5 facts', list: keep(FACTS.flatMap((f) => f.s)) }]
  for (const c of CATS) groups.push({ name: c.name, list: keep(OPTIONS.filter((o) => o.cat === c.id).flatMap((o) => o.src)) })
  return groups.filter((g) => g.list.length)
}

function Home() {
  return (
    <ModelProvider>
      <header className="band hero">
        <div className="wrap">
          <div className="top">
            <div>
              <p className="crumb">Returnal on PS5 · Dash R1 → Melee Square → Jump L1</p>
              <h1>Perfect DMJ, every time</h1>
              <p className="lede">
                The quickest reliable way to land Dash → Melee → Jump at the tightest spacing Returnal accepts, on every press. Macro or hand,
                whichever costs the least time and money. Budget $800.
              </p>
            </div>
            <div className="kpis" aria-live="polite">
              <StageKpi />
              <BestBatchKpi />
              <WindowKpi />
              <ChoiceKpi />
            </div>
          </div>
          <div className="hgrid">
            <FrameModel />
            <Stages />
          </div>
        </div>
      </header>

      <nav className="secnav scroll" aria-label="Sections">
        <a href="#plan">Plans</a>
        <a href="#lab">Test log</a>
        <a href="#facts">Facts</a>
        <a href="#routes">All routes</a>
        <a href="#trainer">Hand baseline</a>
        <a href="#sources">Sources</a>
      </nav>

      <main>
        <Plans />
        <LabLog />

        <section className="band" id="facts">
          <div className="wrap">
            <div className="head">
              <h2>What the numbers rest on</h2>
              <p className="sub">What is known, how sure it is, and what nobody has measured yet.</p>
            </div>
            <dl className="fl">
              {FACTS.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>
                    {f.v} <span className={`conf ${f.c === 'measured' || f.c === 'verified' ? 'v' : ''}`}>{f.c}</span>
                    {f.s.map((s) => (
                      <span key={s.u}>
                        {' '}
                        <a href={s.u} rel="noopener">
                          {s.t}
                        </a>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <OptionsList />
        <Trainer />

        <section className="band alt" id="sources">
          <div className="wrap">
            <div className="head">
              <h2>Sources</h2>
              <p className="sub">Prices and PS5 support shift with system updates; re-check before buying.</p>
            </div>
            {sourceGroups().map((g) => (
              <div key={g.name}>
                <h3 className="sh">{g.name}</h3>
                <ul className="srcs">
                  {g.list.map((s) => (
                    <li key={s.u}>
                      <a href={s.u} rel="noopener">
                        {s.t}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="band foot">
        <div className="wrap">
          <p>Research compiled December 2026. Everything you record is saved in this browser only.</p>
          <Backup />
        </div>
      </footer>
    </ModelProvider>
  )
}
