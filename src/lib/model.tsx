import { createContext, useContext, type ReactNode } from 'react'
import { DEFAULT_MODEL, type Model } from './timing'
import { usePersisted } from './store'

type Ctx = { model: Model; setModel: (v: Model | ((p: Model) => Model)) => void }

const ModelContext = createContext<Ctx | null>(null)

// The frame window and timing settings are shared by the model, the lab and the trainer.
export function ModelProvider({ children }: { children: ReactNode }) {
  const [stored, setModel] = usePersisted<Model>('model', DEFAULT_MODEL)
  const model = { ...DEFAULT_MODEL, ...stored }
  return <ModelContext.Provider value={{ model, setModel }}>{children}</ModelContext.Provider>
}

export function useModel() {
  const c = useContext(ModelContext)
  if (!c) throw new Error('useModel needs ModelProvider')
  return c
}
