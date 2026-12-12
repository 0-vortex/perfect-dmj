export const pct = (x: number) =>
  (x >= 0.9995 && x < 1 ? '99.9' : x < 0.001 && x > 0 ? '<0.1' : String(Math.round(x * 1000) / 10)) + '%'

export const r0 = (x: number) => Math.round(x)

export const when = (t: number) =>
  new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
