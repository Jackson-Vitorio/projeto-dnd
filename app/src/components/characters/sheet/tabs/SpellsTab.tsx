import { Button } from "@/components/ui/button"
import { spellSlots } from "@/data/characters/compendium"
import { useSheet } from "../context"
import { Stat } from "../ui"

export function SpellsTab() {
  const s = useSheet()
  const { char, update } = s
  const slots: number[] = spellSlots(char.className, s.level) || []
  const used = (circle: number) => Number(char.spellSlotsUsed?.[circle]) || 0
  const setUsed = (circle: number, value: number, total: number) =>
    update({ spellSlotsUsed: { ...(char.spellSlotsUsed || {}), [circle]: Math.max(0, Math.min(total, value)) } })

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Toque para gastar um espaço; segure para recuperar um.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {slots.map((total, i) => (
          <Stat key={i} label={`Círculo ${i + 1}`} testId={`slot-${i + 1}`} value={`${total - used(i + 1)}/${total}`}
            hint="restantes"
            onTap={() => setUsed(i + 1, used(i + 1) + 1, total)}
            onLongPress={() => setUsed(i + 1, used(i + 1) - 1, total)} />
        ))}
      </div>
      {slots.length > 0 && <Button variant="outline" onClick={() => update({ spellSlotsUsed: {} })}>Recuperar todos os espaços</Button>}
      {slots.length === 0 && <p className="text-sm text-muted">Esta classe ainda não tem espaços de magia neste nível.</p>}
    </div>
  )
}
