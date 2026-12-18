import { Button } from "@/components/ui/button"

const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"

interface CurrencyPopupProps {
  open: boolean
  onClose: () => void
  onSave: (currency: { pp: number; gp: number; sp: number; cp: number }) => void
  working: { pp: number; gp: number; sp: number; cp: number }
  setWorking: (v: { pp: number; gp: number; sp: number; cp: number }) => void
}

export function CurrencyPopup({ open, onClose, onSave, working, setWorking }: CurrencyPopupProps) {
  if (!open) return null

  const coins = [
    { key: 'pp', label: 'PP (Platina)', icon: '🥇', color: 'text-yellow-300' },
    { key: 'gp', label: 'PO (Ouro)', icon: '🟡', color: 'text-yellow-400' },
    { key: 'sp', label: 'PP (Prata)', icon: '⚪', color: 'text-gray-400' },
    { key: 'cp', label: 'PC (Cobre)', icon: '🟤', color: 'text-amber-600' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-fg mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" /></svg>
          Moedas
        </h2>

        <div className="space-y-3">
          {coins.map((c) => (
            <div key={c.key} className="flex items-center gap-3 px-3 py-2 border border-white/10 rounded-lg bg-white/5">
              <span className="text-2xl">{c.icon}</span>
              <div className="flex-1">
                <p className="text-xs text-muted">{c.label}</p>
                <input type="number" className={FIELD} min={0} defaultValue={working[c.key as keyof typeof working] || 0}
                  onChange={(e) => setWorking({ ...working, [c.key]: Number(e.target.value) || 0 })} />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave(working)}>Salvar</Button>
        </div>
      </div>
    </div>
  )
}