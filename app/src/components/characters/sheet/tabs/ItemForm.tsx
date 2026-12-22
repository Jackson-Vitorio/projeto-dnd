import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ABILITY_ABVS, ABILITY_NAMES } from "@/data/characters/constants"
import { DMG_TYPE_PT, newId, type Any } from "../calc"
import { FIELD } from "../ui"

export type FormKind = "weapon" | "armor" | "shield" | "item"

const DMG_TYPES = Object.values(DMG_TYPE_PT)
const str = (v: unknown) => (v === undefined || v === null ? "" : String(v))
const toNum = (v: string, d = 0) => { const n = Number(v.replace(",", ".")); return Number.isFinite(n) ? n : d }

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block min-w-0 text-sm text-fg"><span className="mb-1 block text-xs text-muted">{label}</span>{children}</label>
}

/** Formulário único: criar item personalizado e editar item existente. */
export function ItemForm({ kind, initial, submitLabel, onSubmit, onCancel, onDelete, lockKind = false }: {
  kind: FormKind; initial?: Any; submitLabel: string; lockKind?: boolean
  onSubmit: (kind: FormKind, item: Any) => void; onCancel: () => void; onDelete?: () => void
}) {
  const [k, setK] = useState<FormKind>(kind)
  const [error, setError] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [f, setF] = useState<Record<string, string | boolean>>(() => ({
    name: str(initial?.name), weight: str(initial?.weight), desc: str(initial?.desc ?? initial?.notes),
    quantity: str(initial?.quantity ?? 1),
    dmg1: str(initial?.dmg1 ?? "1d6"), dmg2: str(initial?.dmg2), dmgType: str(initial?.dmgType || "Cortante"), modifier: str(initial?.modifier || "str"),
    weaponType: str(initial?.type === "ranged" ? "ranged" : "melee"), proficient: initial?.proficient !== false, bonusWeapon: str(initial?.bonusWeapon ?? 0),
    properties: Array.isArray(initial?.properties) ? initial!.properties.join(", ") : str(initial?.properties),
    ac: str(initial?.ac ?? (kind === "shield" ? 2 : 11)), armorType: str(initial?.type && ["LA", "MA", "HA"].includes(initial.type) ? initial.type : "LA"), bonusAc: str(initial?.bonusAc ?? 0),
    stealth: initial?.stealth === true, strength: str(initial?.strength),
  }))
  const set = (key: string, v: string | boolean) => setF((p) => ({ ...p, [key]: v }))
  const text = (key: string) => String(f[key] ?? "")
  const input = (key: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input className={FIELD} value={text(key)} onChange={(e) => set(key, e.target.value)} {...props} />
  )

  const submit = () => {
    const name = text("name").trim()
    if (!name) { setError("Informe o nome."); return }
    const base: Any = { ...(initial || {}), id: initial?.id || newId(), name, weight: toNum(text("weight")), desc: text("desc") }
    if (k === "weapon") {
      Object.assign(base, {
        type: text("weaponType"), dmg1: text("dmg1").trim() || "1", dmg2: text("dmg2").trim(), dmgType: text("dmgType"), modifier: text("modifier"),
        proficient: f.proficient === true, bonusWeapon: toNum(text("bonusWeapon")),
        properties: text("properties").split(",").map((p) => p.trim()).filter(Boolean), equipped: initial?.equipped ?? false,
      })
    } else if (k === "armor") {
      Object.assign(base, { type: text("armorType"), ac: toNum(text("ac"), 10), bonusAc: toNum(text("bonusAc")), stealth: f.stealth === true, strength: text("strength"), equipped: initial?.equipped ?? false })
    } else if (k === "shield") {
      Object.assign(base, { ac: toNum(text("ac"), 2), bonusAc: toNum(text("bonusAc")), equipped: initial?.equipped ?? false })
    } else {
      Object.assign(base, { quantity: Math.max(1, Math.round(toNum(text("quantity"), 1))) })
    }
    onSubmit(k, base)
  }

  return (
    <div className="space-y-3">
      {(kind === "armor" || kind === "shield") && !lockKind && (
        <Field label="Tipo">
          <select aria-label="Tipo de item" className={FIELD} value={k} onChange={(e) => setK(e.target.value as FormKind)}>
            <option value="armor">Armadura</option><option value="shield">Escudo</option>
          </select>
        </Field>
      )}
      <Field label="Nome">{input("name", { "aria-label": "Nome" })}</Field>

      {k === "weapon" && (<>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Dano">{input("dmg1", { "aria-label": "Dano" })}</Field>
          <Field label="Dano versátil">{input("dmg2", { "aria-label": "Dano versátil" })}</Field>
          <Field label="Tipo de dano">
            <select className={FIELD} value={text("dmgType")} onChange={(e) => set("dmgType", e.target.value)}>
              {[...new Set([text("dmgType"), ...DMG_TYPES])].filter(Boolean).map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Atributo">
            <select aria-label="Atributo" className={FIELD} value={text("modifier")} onChange={(e) => set("modifier", e.target.value)}>
              {ABILITY_ABVS.map((a) => <option key={a} value={a}>{(ABILITY_NAMES as Record<string, string>)[a]}</option>)}
            </select>
          </Field>
          <Field label="Corpo a corpo / distância">
            <select className={FIELD} value={text("weaponType")} onChange={(e) => set("weaponType", e.target.value)}>
              <option value="melee">Corpo a corpo</option><option value="ranged">Distância</option>
            </select>
          </Field>
          <Field label="Bônus mágico">{input("bonusWeapon", { inputMode: "numeric", "aria-label": "Bônus mágico" })}</Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={f.proficient === true} onChange={(e) => set("proficient", e.target.checked)} />Proficiente</label>
        <Field label="Propriedades (separadas por vírgula)">{input("properties")}</Field>
      </>)}

      {k === "armor" && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="CA base">{input("ac", { inputMode: "numeric", "aria-label": "CA base" })}</Field>
          <Field label="Categoria">
            <select aria-label="Categoria" className={FIELD} value={text("armorType")} onChange={(e) => set("armorType", e.target.value)}>
              <option value="LA">Leve (soma Des)</option><option value="MA">Média (Des até +2)</option><option value="HA">Pesada (sem Des)</option>
            </select>
          </Field>
          <Field label="Bônus mágico">{input("bonusAc", { inputMode: "numeric" })}</Field>
          <Field label="Força mínima">{input("strength")}</Field>
          <label className="col-span-2 flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={f.stealth === true} onChange={(e) => set("stealth", e.target.checked)} />Desvantagem em Furtividade</label>
        </div>
      )}

      {k === "shield" && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Bônus de CA">{input("ac", { inputMode: "numeric", "aria-label": "Bônus de CA" })}</Field>
          <Field label="Bônus mágico">{input("bonusAc", { inputMode: "numeric" })}</Field>
        </div>
      )}

      {k === "item" && <Field label="Quantidade">{input("quantity", { inputMode: "numeric", "aria-label": "Quantidade" })}</Field>}

      <Field label="Peso (lb)">{input("weight", { inputMode: "decimal" })}</Field>
      <Field label="Notas"><textarea className={FIELD} rows={2} value={text("desc")} onChange={(e) => set("desc", e.target.value)} /></Field>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {onDelete && (confirmDelete
          ? <Button variant="outline" onClick={onDelete}>Confirmar exclusão</Button>
          : <Button variant="outline" onClick={() => setConfirmDelete(true)}>Excluir</Button>)}
        <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit}>{submitLabel}</Button>
      </div>
    </div>
  )
}
