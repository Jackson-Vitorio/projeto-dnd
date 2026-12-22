import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Modal, FIELD } from "./ui"
import { num, resolveField, sameValue, signed, type Any } from "./calc"
import type { EditSpec, Sheet } from "./context"

/** Popup de edição manual. Sempre abre com o valor EFETIVO atual (o editado, se houver) e só guarda uma edição se ela diferir do valor calculado. */
export function EditPopup({ spec, sheet, onClose }: { spec: EditSpec; sheet: Sheet; onClose: () => void }) {
  const { char, update } = sheet
  const manualEdits: Any = char.manualEdits || {}
  const isHp = spec.kind === "hp"
  const isSkill = spec.kind === "skill"

  const effective = isHp ? `${sheet.hp}/${sheet.hpMax}` : String(resolveField(manualEdits, spec.field, spec.computed).value)
  const [text, setText] = useState(effective)
  const [touched, setTouched] = useState(false)
  const [prof, setProf] = useState(isSkill ? sheet.isProf(spec.skill!.name) : false)
  const [expert, setExpert] = useState(isSkill ? sheet.isExpert(spec.skill!.name) : false)
  const [error, setError] = useState("")

  const step = (d: number) => { const n = num(text) ?? 0; setText(String(n + d)); setTouched(true) }
  const computedNow = isSkill ? sheet.skillBonusWith(spec.skill!.abil, prof, expert) : spec.computed

  const skillPatch = () => {
    const key = sheet.skillKey(spec.skill!.name)
    const pl: string[] = char.proficiencies || []
    const el: string[] = char.skillExpertise || []
    const rm = (l: string[]) => l.filter((p) => p !== key)
    return { proficiencies: prof ? [...new Set([...rm(pl), key])] : rm(pl), skillExpertise: expert ? [...new Set([...rm(el), key])] : rm(el) }
  }

  const save = () => {
    const edits = { ...manualEdits }
    if (isHp) {
      const m = /^\s*(\d+)\s*(?:\/\s*(\d+))?\s*$/.exec(text)
      if (!m) { setError("Use o formato 12/20 (atual/máximo) ou só o valor atual."); return }
      const max = m[2] !== undefined ? Number(m[2]) : sheet.hpMax
      const { maxOverride: _drop, ...hpRest } = char.hp || {}
      void _drop
      delete edits.hp
      update({ manualEdits: edits, hp: { ...hpRest, max, current: Math.min(Number(m[1]), max), ...(max !== sheet.hpMaxComputed ? { maxOverride: max } : {}) } })
      return onClose()
    }
    const n = num(text)
    if (touched && n === null) { setError("Digite um número (ex.: 3, +2 ou -1)."); return }
    if (!touched || sameValue(n, computedNow)) delete edits[spec.field]
    else edits[spec.field] = n
    update({ manualEdits: edits, ...(isSkill ? skillPatch() : {}) })
    onClose()
  }

  const restore = () => {
    const edits = { ...manualEdits }
    delete edits[spec.field]
    delete edits.hp
    if (isHp) { const { maxOverride: _drop, ...hpRest } = char.hp || {}; void _drop; update({ manualEdits: edits, hp: { ...hpRest, max: sheet.hpMaxComputed } }) }
    else update({ manualEdits: edits })
    onClose()
  }

  const hasOverride = isHp ? char.hp?.maxOverride !== undefined : manualEdits[spec.field] !== undefined

  return (
    <Modal title={`Editar ${spec.label}`} onClose={onClose} footer={<>
      {hasOverride && <Button variant="outline" onClick={restore}>Restaurar automático</Button>}
      <Button variant="outline" onClick={onClose}>Cancelar</Button>
      <Button onClick={save}>Salvar</Button>
    </>}>
      <div className="space-y-3">
        <p className="text-xs text-muted">
          Valor automático: {isHp ? `${sheet.hpMaxComputed} (máx.)` : spec.kind === "skill" || spec.field.startsWith("save_") || spec.field === "init" ? signed(computedNow) : computedNow}
        </p>
        <div className="flex items-center gap-2">
          {!isHp && <Button variant="outline" onClick={() => step(-1)} aria-label="Diminuir">−</Button>}
          <input aria-label="Valor" className={FIELD} value={text} inputMode={isHp ? "text" : "decimal"} onChange={(e) => { setText(e.target.value); setTouched(true); setError("") }} />
          {!isHp && <Button variant="outline" onClick={() => step(1)} aria-label="Aumentar">+</Button>}
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {isSkill && (
          <div className="flex gap-4 text-sm text-fg">
            <label className="flex items-center gap-2"><input type="checkbox" checked={prof} onChange={(e) => setProf(e.target.checked)} />Proficiente</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={expert} onChange={(e) => setExpert(e.target.checked)} />Especialista</label>
          </div>
        )}
      </div>
    </Modal>
  )
}
