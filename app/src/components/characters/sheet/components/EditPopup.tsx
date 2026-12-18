import { Button } from "@/components/ui/button"

type Any = Record<string, any>

interface EditPopupProps {
  open: { field: string; label: string; kind: string } | null
  onClose: () => void
  onSave: (patch: Any) => void
  working: string
  prof: boolean
  exp: boolean
  setWorking: (v: string) => void
  setProf: (v: boolean) => void
  setExp: (v: boolean) => void
}

export function EditPopup({ open, onClose, onSave, working, prof, exp, setWorking, setProf, setExp }: EditPopupProps) {
  if (!open) return null
  const isSkill = open.kind === "skill"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-fg mb-4">Editar {open.label}</h2>
        <p className="text-xs text-muted mb-4">Valores editados manualmente ficam em destaque (azul).</p>

        {isSkill && (
          <div className="space-y-4 mb-6">
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <input type="checkbox" className="rounded border-white/10 bg-card text-accent focus:ring-accent"
                defaultChecked={prof} onChange={(e) => setProf(e.target.checked)} />
              <span className="text-sm text-fg group-hover:text-accent transition-colors">Proficiente nesta perícia</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <input type="checkbox" className="rounded border-white/10 bg-card text-accent focus:ring-accent"
                defaultChecked={exp} onChange={(e) => setExp(e.target.checked)} />
              <span className="text-sm text-fg group-hover:text-accent transition-colors">Especialização (expertise)</span>
            </label>
          </div>
        )}

        <div className="mb-6">
          <label className="block text-xs text-muted mb-1">Valor</label>
          <input className="w-full border border-white/10 rounded px-2 py-2 bg-card text-fg" defaultValue={working} autoFocus onChange={(e) => setWorking(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave({ field: open.field, value: working, kind: open.kind, prof, exp })}>
            Salvar
          </Button>
        </div>
      </div>
    </div>
  )
}