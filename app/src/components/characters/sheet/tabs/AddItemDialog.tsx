import { useMemo, useState } from "react"
import { filterCatalog, isShield, loadCatalog, toArmor, toGear, toShield, toWeapon, type CatalogKind } from "@/data/characters/catalog"
import { useLoad } from "@/data/characters/compendium"
import { Modal, FIELD } from "../ui"
import type { Any } from "../calc"
import { ItemForm, type FormKind } from "./ItemForm"

const TITLES: Record<CatalogKind, string> = { weapon: "Adicionar arma", armor: "Adicionar armadura ou escudo", item: "Adicionar item" }

function summary(it: Any, kind: CatalogKind): string {
  if (kind === "weapon") return `${it.dmg1 || "—"} ${it.weaponCategory === "martial" ? "· marcial" : it.weaponCategory === "simple" ? "· simples" : ""}`
  if (kind === "armor") return isShield(it) ? `Escudo +${it.ac || 2} CA` : `CA ${it.ac || "—"} · ${it.type}`
  return it.rarity && it.rarity !== "none" ? String(it.rarity) : it.weight ? `${it.weight} lb` : ""
}

/** Adicionar um item OFICIAL (dados do app) ou PERSONALIZADO. onAdd recebe a lista de destino já resolvida. */
export function AddItemDialog({ kind, onAdd, onClose }: { kind: CatalogKind; onAdd: (list: "weapons" | "armors" | "shields" | "items", item: Any) => void; onClose: () => void }) {
  const [mode, setMode] = useState<"official" | "custom">("official")
  const [q, setQ] = useState("")
  const catalog = useLoad(loadCatalog)

  const results = useMemo(() => {
    const all = filterCatalog(catalog.value || [], kind)
    const term = q.trim().toLowerCase()
    const list = term ? all.filter((i) => String(i.name).toLowerCase().includes(term)) : all
    return [...list].sort((a, b) => {
      const sa = String(a.name).toLowerCase().startsWith(term) ? 0 : 1
      const sb = String(b.name).toLowerCase().startsWith(term) ? 0 : 1
      return sa - sb || String(a.name).localeCompare(String(b.name))
    }).slice(0, 60)
  }, [catalog.value, kind, q])

  const pick = (it: Any) => {
    if (kind === "weapon") onAdd("weapons", toWeapon(it))
    else if (kind === "armor") isShield(it) ? onAdd("shields", toShield(it)) : onAdd("armors", toArmor(it))
    else onAdd("items", toGear(it))
    onClose()
  }

  const custom = (k: FormKind, item: Any) => {
    onAdd(k === "weapon" ? "weapons" : k === "armor" ? "armors" : k === "shield" ? "shields" : "items", item)
    onClose()
  }

  return (
    <Modal title={TITLES[kind]} onClose={onClose} wide>
      <div className="space-y-3">
        <div className="flex gap-1">
          {([["official", "Oficial"], ["custom", "Personalizado"]] as const).map(([m, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium ${mode === m ? "bg-accent text-white" : "bg-white/5 text-fg"}`}>{label}</button>
          ))}
        </div>

        {mode === "official" ? (
          <div className="space-y-2">
            <input className={FIELD} placeholder="Buscar pelo nome…" aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
            {catalog.error && <p role="alert" className="text-sm text-danger">Não foi possível carregar o catálogo: {catalog.error}</p>}
            {!catalog.value && !catalog.error && <p className="text-sm text-muted">Carregando catálogo…</p>}
            <div className="space-y-1" data-testid="catalog-results">
              {results.map((it, i) => (
                <button key={`${it.name}-${it.source}-${i}`} type="button" onClick={() => pick(it)}
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded border border-white/10 bg-card px-3 py-2 text-left text-sm text-fg hover:bg-white/10">
                  <span className="min-w-0 break-words">{it.name} <span className="text-xs text-muted">[{it.source}]</span></span>
                  <span className="shrink-0 text-xs text-muted">{summary(it, kind)}</span>
                </button>
              ))}
              {catalog.value && results.length === 0 && <p className="text-sm text-muted">Nada encontrado. Use a aba Personalizado.</p>}
            </div>
          </div>
        ) : (
          <ItemForm kind={kind === "armor" ? "armor" : kind} submitLabel="Adicionar" onSubmit={custom} onCancel={onClose} />
        )}
      </div>
    </Modal>
  )
}
