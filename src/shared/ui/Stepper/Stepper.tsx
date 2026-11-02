import { Minus, Plus } from 'lucide-react'

export function Stepper({ value, set, label = 'Quantité' }: { value: number; set: (value: number) => void; label?: string }) {
  return <div className="stepper"><button type="button" aria-label={`Réduire ${label}`} onClick={() => set(Math.max(1, value - 1))}><Minus size={14} /></button><b>{value}</b><button type="button" aria-label={`Augmenter ${label}`} onClick={() => set(value + 1)}><Plus size={14} /></button></div>
}
