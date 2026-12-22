import { SKILLS } from "@/data/characters/constants"
import { signed } from "../calc"
import { useRoll } from "../roller"
import { useSheet } from "../context"
import { Stat } from "../ui"

export function SkillsTab() {
  const s = useSheet()
  const roll = useRoll()
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {SKILLS.map((sk) => {
        const computed = s.skillBonus(sk)
        const field = `skill_${s.skillKey(sk.name)}`
        const f = s.field(field, computed)
        const label = `${s.isProf(sk.name) ? "★ " : ""}${s.isExpert(sk.name) ? "(exp) " : ""}${sk.name}`
        return <Stat key={sk.name} label={label} testId={`skill-${s.skillKey(sk.name)}`} value={signed(Number(f.value))} edited={f.edited}
          onTap={() => roll.check(sk.name, Number(f.value))}
          onLongPress={() => s.openEdit({ field, label: sk.name, kind: "skill", computed, skill: sk })} />
      })}
    </div>
  )
}
