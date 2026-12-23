import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { CatalogKind } from "@/data/characters/catalog"
import { AddButton, Modal, Section } from "../ui"
import { capacityLb, carriedWeight, COIN_KEYS, COIN_LABELS, coinsInGp, type Any } from "../calc"
import { useSheet } from "../context"
import { AddItemDialog } from "./AddItemDialog"
import { AttackRow } from "./AttackRow"
import { ItemForm, type FormKind } from "./ItemForm"

type ListKey = "weapons" | "armors" | "shields" | "items"
const ARMOR_PT: Record<string, string> = { LA: "Leve", MA: "Média", HA: "Pesada" }
const FORM_KIND: Record<ListKey, FormKind> = { weapons: "weapon", armors: "armor", shields: "shield", items: "item" }
const bonusN = (v: unknown) => Number(String(v ?? 0).replace("+", "")) || 0

function details(k: ListKey, it: Any): [string, string][] {
  const out: [string, string][] = []
  if (k === "armors") out.push(["CA", String((Number(it.ac) || 10) + bonusN(it.bonusAc))], ["Categoria", ARMOR_PT[String(it.type || "").split("|")[0]] || "Leve"])
  if (k === "shields") out.push(["Bônus de CA", `+${(Number(it.ac) || 2) + bonusN(it.bonusAc)}`])
  if (it.stealth) out.push(["Furtividade", "desvantagem"])
  if (it.strength) out.push(["Força mínima", String(it.strength)])
  if (it.rarity) out.push(["Raridade", String(it.rarity)])
  out.push(["Peso", it.weight ? `${it.weight} lb` : "sem peso"])
  return out
}

function EquipToggle({ on, onClick, label = "Equipada" }: { on: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${on ? "bg-accent text-white" : "bg-white/10 text-fg"}`}>
      {on ? `✓ ${label}` : "Guardada"}
    </button>
  )
}

export function EquipmentTab() {
  const s = useSheet()
  const { char, update } = s
  const [adding, setAdding] = useState<CatalogKind | null>(null)
  const [editing, setEditing] = useState<{ list: ListKey; index: number } | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const show = (list: ListKey, index: number) => { setIsEditing(false); setEditing({ list, index }) }
  const row = (k: ListKey, item: Any, i: number, testId: string) => (
    <button key={item.id || `${k}-${item.name}-${i}`} type="button" data-testid={testId} onClick={() => show(k, i)}
      className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-left">
      <span className="min-w-0 break-words font-semibold text-fg">{item.name}{Number(item.quantity) > 1 ? ` ×${item.quantity}` : ""}</span>
      {item.equipped && <span className="shrink-0 text-xs text-accent">✓ Equipada</span>}
    </button>
  )

  const list = (k: ListKey): Any[] => char[k] || []
  const addTo = (k: ListKey, item: Any) => update({ [k]: [...list(k), item] })
  const replaceAt = (k: ListKey, i: number, item: Any) => update({ [k]: list(k).map((x, j) => (j === i ? item : x)) })
  const removeAt = (k: ListKey, i: number) => update({ [k]: list(k).filter((_, j) => j !== i) })
  /** Armadura e escudo: só um de cada equipado por vez. Armas e itens: livre. */
  const toggleEquip = (k: ListKey, i: number) => {
    const exclusive = k === "armors" || k === "shields"
    update({ [k]: list(k).map((x, j) => (j === i ? { ...x, equipped: !x.equipped } : exclusive ? { ...x, equipped: false } : x)) })
  }
  const setQty = (i: number, qty: number) => replaceAt("items", i, { ...list("items")[i], quantity: Math.max(1, qty) })
  const setCoin = (k: string, value: number) => update({ currency: { ...(char.currency || {}), [k]: Math.max(0, Math.floor(Number.isFinite(value) ? value : 0)) } })

  const defense = [
    ...list("armors").map((item, index) => ({ list: "armors" as ListKey, item, index })),
    ...list("shields").map((item, index) => ({ list: "shields" as ListKey, item, index })),
  ]
  const weight = carriedWeight(char)
  const capacity = capacityLb(char)
  const editingItem = editing ? list(editing.list)[editing.index] : null

  return (
    <div className="space-y-6">
      <Section title="Armas" action={<AddButton onClick={() => setAdding("weapon")}>+ Adicionar arma</AddButton>}>
        <div className="space-y-2">
          {list("weapons").map((w, i) => row("weapons", w, i, "weapon-row"))}
        </div>
      </Section>

      <Section title="Armadura e escudo" action={<AddButton onClick={() => setAdding("armor")}>+ Adicionar</AddButton>}>
        <p className="text-sm text-fg">CA atual: <b data-testid="equip-ac">{s.ac}</b></p>
        {defense.length === 0 && <p className="text-sm text-muted">Nenhuma armadura ou escudo. Sem armadura, a CA é 10 + Destreza.</p>}
        <div className="space-y-2">
          {defense.map(({ list: k, item, index }) => row(k, item, index, "defense-row"))}
        </div>
      </Section>

      <Section title="Itens" action={<AddButton onClick={() => setAdding("item")}>+ Adicionar item</AddButton>}>
        {list("items").length === 0 && <p className="text-sm text-muted">Mochila vazia.</p>}
        <div className="space-y-2">
          {list("items").map((it, i) => row("items", it, i, "item-row"))}
        </div>
        <p className={`text-xs ${weight > capacity ? "text-danger" : "text-muted"}`} data-testid="weight">Carga: {Math.round(weight * 10) / 10} / {capacity} lb{weight > capacity ? " (sobrecarregado)" : ""}</p>
      </Section>

      <Section title="Moedas">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {COIN_KEYS.map((k) => (
            <div key={k} className="min-w-0 rounded-lg border border-white/10 bg-white/5 p-2 text-center">
              <label className="block text-xs text-muted" htmlFor={`coin-${k}`}>{COIN_LABELS[k]} ({k})</label>
              <input id={`coin-${k}`} aria-label={`Moeda ${k}`} className="mt-1 w-full rounded border border-white/10 bg-card px-1 py-1 text-center font-mono text-fg"
                inputMode="numeric" value={String(Number(char.currency?.[k]) || 0)} onChange={(e) => setCoin(k, Number(e.target.value.replace(/\D/g, "")))} />
              <div className="mt-1 flex justify-center gap-1">
                <Button size="sm" variant="outline" aria-label={`Menos 1 ${k}`} onClick={() => setCoin(k, (Number(char.currency?.[k]) || 0) - 1)}>−</Button>
                <Button size="sm" variant="outline" aria-label={`Mais 1 ${k}`} onClick={() => setCoin(k, (Number(char.currency?.[k]) || 0) + 1)}>+</Button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted">Total: <span data-testid="coins-total">{Math.round(coinsInGp(char.currency) * 100) / 100}</span> po</p>
      </Section>

      {adding && <AddItemDialog kind={adding} onAdd={addTo} onClose={() => setAdding(null)} />}

      {editing && editingItem && (
        <Modal title={isEditing ? `Editar ${editingItem.name}` : editingItem.name} onClose={() => setEditing(null)} wide>
          {isEditing ? (
            <ItemForm kind={FORM_KIND[editing.list]} lockKind initial={editingItem} submitLabel="Salvar"
              onSubmit={(_, item) => { replaceAt(editing.list, editing.index, item); setIsEditing(false) }}
              onCancel={() => setIsEditing(false)}
              onDelete={editingItem.isDefault ? undefined : () => { removeAt(editing.list, editing.index); setEditing(null) }} />
          ) : (
            <div className="space-y-3 text-sm text-fg">
              {details(editing.list, editingItem).map(([label, value]) => (
                <p key={label} className="break-words"><span className="text-muted">{label}: </span>{value}</p>
              ))}
              <p className="whitespace-pre-line break-words">{editingItem.desc || editingItem.notes || "Sem descrição."}</p>
              {editing.list === "weapons" && <AttackRow w={editingItem} />}
              {editing.list === "items" ? (
                <div className="flex items-center gap-2">
                  <span className="text-muted">Quantidade:</span>
                  <Button size="sm" variant="outline" aria-label="Diminuir" onClick={() => setQty(editing.index, (Number(editingItem.quantity) || 1) - 1)}>−</Button>
                  <span className="w-7 text-center font-mono" data-testid="item-qty">{Number(editingItem.quantity) || 1}</span>
                  <Button size="sm" variant="outline" aria-label="Aumentar" onClick={() => setQty(editing.index, (Number(editingItem.quantity) || 1) + 1)}>+</Button>
                </div>
              ) : <EquipToggle on={!!editingItem.equipped} onClick={() => toggleEquip(editing.list, editing.index)} />}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditing(null)}>Fechar</Button>
                <Button onClick={() => setIsEditing(true)}>Editar</Button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
