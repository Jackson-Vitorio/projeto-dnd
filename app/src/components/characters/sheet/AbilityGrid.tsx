import { ABILITY_ABVS, ABILITY_SHORT } from "@/data/characters/constants"
import { computedScore } from "@/data/characters/compendium"
import { signed } from "./calc"
import { useRoll } from "./roller"
import { useSheet } from "./context"
import { Stat } from "./ui"

type A = keyof typeof ABILITY_SHORT

/** Um cartão por atributo: teste e salvaguarda. Toque rola, segurar edita. */
export function AbilityGrid() {
  const s = useSheet()
  const roll = useRoll()
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-fg">Testes e salvaguardas</h3>
      <p className="text-xs text-muted">Toque para rolar, segure para editar. ★ = proficiente.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ABILITY_ABVS.map((a) => {
          const name = ABILITY_SHORT[a as A]
          const score = s.field(`attr_${a}`, computedScore(s.char, a))
          const save = s.field(`save_${a}`, s.saveBonus(a))
          const mod = s.mod(a)
          return (
            <div key={a} className="min-w-0 space-y-1">
              <Stat label={`${name} ${score.value}`} testId={`attr-${a}`} value={`Teste ${signed(mod)}`} edited={score.edited}
                onTap={() => roll.check(`Teste de ${name}`, mod)}
                onLongPress={() => s.openEdit({ field: `attr_${a}`, label: name, kind: "number", computed: computedScore(s.char, a) })} />
              <Stat label={`Salvaguarda${s.saves.includes(a) ? " ★" : ""}`} testId={`save-${a}`} value={signed(Number(save.value) || 0)} edited={save.edited}
                onTap={() => roll.check(`Salvaguarda de ${name}`, Number(save.value) || 0)}
                onLongPress={() => s.openEdit({ field: `save_${a}`, label: `Salvaguarda de ${name}`, kind: "number", computed: s.saveBonus(a) })} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
