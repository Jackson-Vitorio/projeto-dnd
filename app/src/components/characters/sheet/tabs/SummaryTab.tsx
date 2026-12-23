import { CLASS_HIT_DICE } from "@/data/characters/constants"
import { AbilityGrid } from "../AbilityGrid"
import { useRoll } from "../roller"
import { useSheet } from "../context"
import { Stat } from "../ui"
import { signed } from "../calc"

const BONUSES = [
  ["alert14", "Alerta 2014 (+5 iniciativa)"],
  ["alert24", "Alerta 2024 (+proficiência na iniciativa)"],
  ["tough", "Vigoroso (+2 PV por nível)"],
  ["observant", "Observador 2014 (+5 Percepção passiva)"],
  ["defense", "Estilo de luta Defesa (+1 CA com armadura)"],
]

export function SummaryTab() {
  const s = useSheet()
  const roll = useRoll()
  const { char } = s
  const perception = s.skillBonus({ name: "Percepção", abil: "wis" })
  const hd = (CLASS_HIT_DICE as Record<string, number>)[char.className] || 8
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Antecedente" value={typeof char.background === "string" ? char.background : char.background?.name || "Nenhum"} />
        <Stat label="Alinhamento" value={char.alignment || "Neutro"} />
        <Stat label="Jogador" value={char.playerName || "Não informado"} />
        <Stat label="Idiomas" value={(char.languages || []).join(", ") || "Nenhum"} />
        <Stat label="Dado de vida" value={`${s.level}d${hd}`} />
        <Stat label="Bônus de proficiência" value={signed(s.prof)} />
        <Stat label="Percepção passiva" value={10 + perception + (s.char.bonusFlags?.includes("observant") ? 5 : 0)} onTap={() => roll.check("Percepção", perception)} />
      </div>
      <AbilityGrid />
      <details className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-fg">
        <summary className="cursor-pointer font-semibold">Talentos que mudam valores</summary>
        {BONUSES.map(([id, label]) => (
          <label key={id} className="mt-2 flex items-center gap-2">
            <input type="checkbox" checked={!!char.bonusFlags?.includes(id)}
              onChange={(e) => s.update({ bonusFlags: e.target.checked ? [...(char.bonusFlags || []), id] : char.bonusFlags.filter((x: string) => x !== id) })} />
            {label}
          </label>
        ))}
      </details>
    </div>
  )
}
