import { usePersisted } from '~/lib/store'
import { STAGES } from '~/content/plan'

type Done = Record<string, boolean>

export function useStages() {
  const [done, setDone] = usePersisted<Done>('stages', {})
  const n = STAGES.filter((s) => done[s.id]).length
  const current = STAGES.findIndex((s) => !done[s.id])
  return { done, setDone, n, current }
}

export function StageKpi() {
  const { current } = useStages()
  return (
    <div className="kpi">
      <b>{current < 0 ? 'Done' : `${current + 1} of ${STAGES.length}`}</b>
      <span>{current < 0 ? 'Perfect DMJ, every time' : STAGES[current].t}</span>
    </div>
  )
}

export function Stages() {
  const { done, setDone, n, current } = useStages()
  return (
    <aside className="panel" aria-labelledby="roadh">
      <h3 id="roadh">Road to perfect</h3>
      <div className="prog">
        <i style={{ width: `${(n / STAGES.length) * 100}%` }} />
      </div>
      <p className="small">
        {current < 0 ? 'Every stage done.' : `${n} of ${STAGES.length} done. Now: ${STAGES[current].t}.`}
      </p>
      <ol className="stages">
        {STAGES.map((s, i) => (
          <li key={s.id} className={[done[s.id] ? 'done' : '', i === current ? 'now' : ''].join(' ').trim()}>
            <label htmlFor={`cb-${s.id}`}>
              <input
                type="checkbox"
                id={`cb-${s.id}`}
                checked={!!done[s.id]}
                onChange={(e) => setDone((d) => ({ ...d, [s.id]: e.target.checked }))}
              />
              <span>
                <b>{s.t}</b>
                <small>{s.d}</small>
              </span>
            </label>
          </li>
        ))}
      </ol>
    </aside>
  )
}
