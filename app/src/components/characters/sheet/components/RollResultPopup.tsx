import { Button } from "@/components/ui/button"

interface RollResultPopupProps {
  open: { label: string; roll: number; total: number; result: number } | null
  onClose: () => void
}

export function RollResultPopup({ open, onClose }: RollResultPopupProps) {
  if (!open) return null
  const isCrit = open.roll === 20
  const isFail = open.roll === 1
  const color = isCrit ? "text-success" : isFail ? "text-danger" : "text-accent"
  const labelCrit = isCrit ? " CRÍTICO!" : isFail ? " FALHA CRÍTICA!" : ""
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md text-center" onClick={(e) => e.stopPropagation()}>
        <div className={`text-6xl font-bold mb-2 ${color}`}>{open.roll}</div>
        <div className="text-sm text-muted mb-4">{open.label}{labelCrit}</div>
        <div className="text-lg font-bold text-fg mb-6">
          Total: {open.total} (d20 {open.roll} {open.total >= 0 ? "+" : ""}{open.total - open.roll})
        </div>
        <Button onClick={onClose} className="w-full">OK</Button>
      </div>
    </div>
  )
}