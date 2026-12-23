import { useState } from "react"
import { Button } from "@/components/ui/button"
import { EntryRenderer } from "@/components/data/EntryRenderer"
import { CLASS_HIT_DICE, calcMod, calcProfBonus } from "@/data/characters/constants"
import { hitPoints, hpBonus, keyOf } from "@/data/characters/compendium"
import { Modal } from "./ui"
import { signed, type Any } from "./calc"
import type { Sheet } from "./context"

/** Confirma a mudança de nível (antes o popup só tinha "Fechar" e o nível nunca mudava). */
export function LevelPopup({ to, sheet, onClose }: { to: number; sheet: Sheet; onClose: () => void }) {
  const { char, cls, level: from, update } = sheet
  const [sub, setSub] = useState<Any | null>(null)
  const up = to > from
  const hd = (CLASS_HIT_DICE as Record<string, number>)[char.className] || 8
  const classSource = char.classSource || cls?.source || ""
  const subs: Any[] = (cls?.subclasses || []).filter((s: Any) => !classSource || s.classSource === classSource || s.source === classSource)
  const subLevels: number[] = (cls?.subclassFeatures || []).map((f: Any) => Number(f.level)).filter(Boolean)
  const firstSubLevel = subLevels.length ? Math.min(...subLevels) : 3
  const needsSub = up && !char.subclass && subs.length > 0 && to >= firstSubLevel
  const levelFeatures: Any[] = (cls?.features || []).filter((f: Any) => f.level === to)
  const conMod = Number(calcMod(sheet.score("con")))
  const avgGain = Math.floor(hd / 2) + 1 + conMod

  const confirm = () => {
    const nextMax = hitPoints(char.className, to, sheet.score("con")) + hpBonus({ ...char, subclass: sub?.name || char.subclass }, to)
    const hasOverride = char.hp?.maxOverride !== undefined
    const delta = hasOverride ? 0 : nextMax - sheet.hpMaxComputed
    const cap = hasOverride ? Number(char.hp.maxOverride) : nextMax
    const current = Math.max(0, Math.min(cap, sheet.hp + delta))
    update({ level: to, hp: { ...(char.hp || {}), max: cap, current }, ...(sub ? { subclass: sub.name, subclassSource: sub.source } : {}) })
    onClose()
  }

  return (
    <Modal title={`Nível ${from} → ${to}`} onClose={onClose} footer={<>
      <Button variant="outline" onClick={onClose}>Cancelar</Button>
      <Button onClick={confirm} disabled={needsSub && !sub}>{up ? "Subir de nível" : "Descer de nível"}</Button>
    </>}>
      <div className="space-y-3 text-sm">
        <div className="rounded border border-white/10 bg-white/5 p-3 text-fg">
          <div className="flex justify-between"><span>Dado de vida</span><span>d{hd}</span></div>
          {up && <div className="mt-1 flex justify-between"><span>PV ganhos (média)</span><span>{Math.max(1, avgGain)}</span></div>}
          {calcProfBonus(to) !== calcProfBonus(from) && <div className="mt-1 flex justify-between"><span>Bônus de proficiência</span><span>{signed(calcProfBonus(to))}</span></div>}
        </div>
        {up && levelFeatures.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted">Características da classe neste nível:</p>
            {levelFeatures.map((f, i) => (
              <details key={i} className="rounded border border-white/10 bg-white/5">
                <summary className="cursor-pointer px-2 py-1 text-fg">{f.name}</summary>
                <div className="space-y-2 p-3 text-muted"><EntryRenderer entries={f.entries} /></div>
              </details>
            ))}
          </div>
        )}
        {needsSub && (
          <div className="space-y-1">
            <p className="text-xs text-muted">Escolha sua subclasse:</p>
            {subs.map((s) => (
              <button key={keyOf(s)} type="button" aria-pressed={sub ? keyOf(sub) === keyOf(s) : false}
                className={`w-full rounded border px-3 py-2 text-left text-sm text-fg ${sub && keyOf(sub) === keyOf(s) ? "border-accent bg-accent/20" : "border-white/10 bg-card hover:bg-white/10"}`}
                onClick={() => setSub(s)}>{s.name} <span className="text-xs text-muted">[{s.source}]</span></button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
