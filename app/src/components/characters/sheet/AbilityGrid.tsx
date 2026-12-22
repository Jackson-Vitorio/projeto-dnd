import { ABILITY_ABVS, ABILITY_SHORT } from "@/data/characters/constants"
import { computedScore } from "@/data/characters/compendium"
import { signed } from "./calc"
import { useRoll } from "./roller"
import { useSheet } from "./context"
import { Stat } from "./ui"

type A = keyof typeof ABILITY_SHORT

/** Salvaguardas e testes de atributo: toque rola, segurar edita. Usado em Combate e Resumo. */
export function AbilityGrid() {
  const s = useSheet()
  const roll = useRoll()
  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-fg">Salvaguardas</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ABILITY_ABVS.map((a) => {
            const label = `Salv. ${ABILITY_SHORT[a as A]}${s.saves.includes(a) ? " ★" : ""}`
            const computed = s.saveBonus(a)
            const f = s.field(`save_${a}`, computed)
            return <Stat key={a} label={label} testId={`save-${a}`} value={typeof f.value === "number" ? signed(f.value) : f.value} edited={f.edited}
              onTap={() => roll.check(label.replace(" ★", ""), Number(f.value) || 0)}
              onLongPress={() => s.openEdit({ field: `save_${a}`, label, kind: "number", computed })} />
          })}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-fg">Atributos (teste de atributo)</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ABILITY_ABVS.map((a) => {
            const computed = computedScore(s.char, a)
            const f = s.field(`attr_${a}`, computed)
            const bonus = s.mod(a)
            return <Stat key={a} label={ABILITY_SHORT[a as A]} testId={`attr-${a}`} value={f.value} edited={f.edited} hint={`mod ${signed(bonus)}`}
              onTap={() => roll.check(`Teste de ${ABILITY_SHORT[a as A]}`, bonus)}
              onLongPress={() => s.openEdit({ field: `attr_${a}`, label: ABILITY_SHORT[a as A], kind: "number", computed })} />
          })}
        </div>
      </div>
    </div>
  )
}
