import { Button } from "@/components/ui/button"
import { signed } from "../calc"
import { AbilityGrid } from "../AbilityGrid"
import { useRoll } from "../roller"
import { useSheet } from "../context"
import { Section, Stat } from "../ui"
import { AttackRow } from "./AttackRow"

export function CombatTab() {
  const s = useSheet()
  const roll = useRoll()
  const { char, update } = s
  const ac = s.field("ac", s.acComputed)
  const init = s.field("init", s.init)
  const hpEdited = char.hp?.maxOverride !== undefined
  const temp = Number(char.hp?.temp) || 0
  const setHp = (current: number) => update({ hp: { ...char.hp, max: s.hpMax, current: Math.max(0, Math.min(s.hpMax, current)) } })
  const equipped: any[] = (char.weapons || []).filter((w: any) => w.equipped)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="CA" testId="ac" value={ac.value} edited={ac.edited} onLongPress={() => s.openEdit({ field: "ac", label: "CA", kind: "number", computed: s.acComputed })} />
        <Stat label="Iniciativa" testId="init" value={signed(Number(init.value))} edited={init.edited}
          onTap={() => roll.check("Iniciativa", Number(init.value))}
          onLongPress={() => s.openEdit({ field: "init", label: "Iniciativa", kind: "number", computed: s.init })} />
        <Stat label="PV" testId="hp" value={`${s.hp}/${s.hpMax}`} edited={hpEdited} onLongPress={() => s.openEdit({ field: "hp", label: "PV", kind: "hp", computed: s.hpMaxComputed })} />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {[-5, -1, 1, 5].map((d) => <Button key={d} variant="outline" onClick={() => setHp(s.hp + d)}>{signed(d)} PV</Button>)}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-fg">
        <span>PV temporários: <b data-testid="temp-hp">{temp}</b></span>
        <Button size="sm" variant="outline" onClick={() => update({ hp: { ...char.hp, temp: Math.max(0, temp - 1) } })}>−</Button>
        <Button size="sm" variant="outline" onClick={() => update({ hp: { ...char.hp, temp: temp + 1 } })}>+</Button>
      </div>
      <Button variant="outline" onClick={() => update({ hp: { ...char.hp, max: s.hpMax, current: s.hpMax, temp: 0 }, spellSlotsUsed: {} })}>Descanso longo</Button>

      <Section title="Ataques">
        {equipped.length === 0
          ? <p className="text-sm text-muted">Nenhuma arma equipada. Equipe armas na aba Equipamento.</p>
          : <div className="space-y-2">{equipped.map((w, i) => <AttackRow key={w.id || `${w.name}-${i}`} w={w} />)}</div>}
      </Section>

      <AbilityGrid />
    </div>
  )
}
