import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { signed, weaponStats, type Any } from "../calc"
import { useRoll } from "../roller"
import { useSheet } from "../context"

/** Linha de arma com rolagem de acerto e de dano (aba Combate e aba Equipamento). */
export function AttackRow({ w, extra }: { w: Any; extra?: ReactNode }) {
  const { char } = useSheet()
  const roll = useRoll()
  const st = weaponStats(char, w)
  const spec = { label: w.name, formula: st.dmg1, flat: st.flat, type: st.dmgType }
  return (
    <div className="min-w-0 space-y-2 rounded-lg border border-white/10 bg-white/5 p-3" data-testid="attack-row">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold text-fg">{w.name}</p>
          <p className="break-words text-xs text-muted">
            {signed(st.attack)} para acertar · {st.dmgLabel} {st.dmgType}
            {w.dmg2 ? ` · versátil ${w.dmg2}` : ""}
          </p>
          {Array.isArray(w.properties) && w.properties.length > 0 && <p className="break-words text-[11px] text-muted">{w.properties.join(", ")}</p>}
        </div>
        {extra}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" onClick={() => roll.attack(`Ataque: ${w.name}`, st.attack, spec)}>Atacar {signed(st.attack)}</Button>
        <Button size="sm" variant="outline" onClick={() => roll.damage({ ...spec, label: `Dano: ${w.name}` })}>Dano {st.dmgLabel}</Button>
      </div>
    </div>
  )
}
