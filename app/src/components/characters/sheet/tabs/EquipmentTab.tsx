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
          {list("weapons").map((w, i) => (
            <AttackRow key={w.id || `${w.name}-${i}`} w={w} extra={
              <div className="flex shrink-0 flex-col items-end gap-1">
                <EquipToggle on={!!w.equipped} onClick={() => toggleEquip("weapons", i)} />
                <button type="button" className="text-xs text-accent underline" onClick={() => setEditing({ list: "weapons", index: i })}>Editar</button>
              </div>
            } />
          ))}
        </div>
      </Section>

      <Section title="Armadura e escudo" action={<AddButton onClick={() => setAdding("armor")}>+ Adicionar</AddButton>}>
        <p className="text-sm text-fg">CA atual: <b data-testid="equip-ac">{s.ac}</b></p>
        {defense.length === 0 && <p className="text-sm text-muted">Nenhuma armadura ou escudo. Sem armadura, a CA é 10 + Destreza.</p>}
        <div className="space-y-2">
          {defense.map(({ list: k, item, index }) => (
            <div key={item.id || `${k}-${index}`} data-testid="defense-row" className="min-w-0 space-y-1 rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-fg">{item.name} <span className="text-xs font-normal text-muted">{k === "shields" ? "Escudo" : "Armadura"}</span></p>
                  <p className="break-words text-xs text-muted">
                    {k === "shields" ? `+${(Number(item.ac) || 2) + bonusN(item.bonusAc)} CA` : `CA ${(Number(item.ac) || 10) + bonusN(item.bonusAc)} · ${ARMOR_PT[String(item.type || "").split("|")[0]] || "Leve"}`}
                    {item.stealth ? " · desv. Furtividade" : ""}{item.strength ? ` · For ${item.strength}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <EquipToggle on={!!item.equipped} onClick={() => toggleEquip(k, index)} />
                  <button type="button" className="text-xs text-accent underline" onClick={() => setEditing({ list: k, index })}>Editar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Itens" action={<AddButton onClick={() => setAdding("item")}>+ Adicionar item</AddButton>}>
        {list("items").length === 0 && <p className="text-sm text-muted">Mochila vazia.</p>}
        <div className="space-y-2">
          {list("items").map((it, i) => (
            <div key={it.id || `${it.name}-${i}`} data-testid="item-row" className="flex min-w-0 items-start justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3">
              <div className="min-w-0 flex-1" onClick={() => setEditing({ list: "items", index: i })}>
                <p className="break-words font-semibold text-fg">{it.name}</p>
                {it.desc && <p className="break-words text-xs text-muted line-clamp-2">{it.desc}</p>}
                <p className="text-xs text-muted">{it.weight ? `${it.weight} lb` : "sem peso"}{it.rarity ? ` · ${it.rarity}` : ""}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button size="sm" variant="outline" aria-label={`Diminuir ${it.name}`} onClick={(e) => { e.stopPropagation(); setQty(i, (Number(it.quantity) || 1) - 1) }}>−</Button>
                <span className="w-7 text-center font-mono text-fg" data-testid="item-qty">{Number(it.quantity) || 1}</span>
                <Button size="sm" variant="outline" aria-label={`Aumentar ${it.name}`} onClick={(e) => { e.stopPropagation(); setQty(i, (Number(it.quantity) || 1) + 1) }}>+</Button>
              </div>
            </div>
          ))}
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
        <Modal title={`Editar ${editingItem.name}`} onClose={() => setEditing(null)} wide>
          {editingItem.desc && <p className="mb-3 whitespace-pre-line break-words text-xs text-muted">{editingItem.desc}</p>}
          {editing.list === "weapons" && <p className="mb-3 text-xs text-muted">O acerto é calculado a partir do atributo, da proficiência e do bônus mágico.</p>}
          <ItemForm kind={FORM_KIND[editing.list]} lockKind initial={editingItem} submitLabel="Salvar"
            onSubmit={(_, item) => { replaceAt(editing.list, editing.index, item); setEditing(null) }}
            onCancel={() => setEditing(null)}
            onDelete={editingItem.isDefault ? undefined : () => { removeAt(editing.list, editing.index); setEditing(null) }} />
        </Modal>
      )}
    </div>
  )
}
