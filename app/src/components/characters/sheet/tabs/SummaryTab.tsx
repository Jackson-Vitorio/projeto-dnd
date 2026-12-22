import { CLASS_HIT_DICE } from "@/data/characters/constants"
import { AbilityGrid } from "../AbilityGrid"
import { useRoll } from "../roller"
import { useSheet } from "../context"
import { Stat } from "../ui"
import { signed } from "../calc"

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
        <Stat label="Percepção passiva" value={10 + perception} onTap={() => roll.check("Percepção", perception)} />
      </div>
      <AbilityGrid />
    </div>
  )
}
