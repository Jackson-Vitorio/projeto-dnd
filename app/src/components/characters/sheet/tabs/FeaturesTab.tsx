import { useMemo, type ReactNode } from "react"
import { EntryRenderer } from "@/components/data/EntryRenderer"
import { loadBackgrounds, useLoad } from "@/data/characters/compendium"
import { toPlainText, type EntryNode } from "@/utils/entries"
import { SubTabs, type SubTabItem } from "../SubTabs"
import { useSheet } from "../context"
import type { Any } from "../calc"

const clean = (name: unknown) => toPlainText(name as EntryNode).replace(/^(Feature|Característica):\s*/i, "")

/** Cada entrada NOMEADA vira uma subaba; textos soltos ficam juntos em "Descrição". */
export function splitEntries(entries: unknown): SubTabItem[] {
  const list = Array.isArray(entries) ? entries : entries == null ? [] : [entries]
  const items: SubTabItem[] = []
  const loose: unknown[] = []
  list.forEach((e, i) => {
    if (e && typeof e === "object" && !Array.isArray(e) && (e as Any).name) {
      items.push({ id: `n${i}`, label: clean((e as Any).name), content: <EntryRenderer entries={{ ...(e as Any), name: undefined } as EntryNode} /> })
    } else if (e != null && e !== "") loose.push(e)
  })
  if (loose.length) items.unshift({ id: "desc", label: "Descrição", content: <EntryRenderer entries={loose as EntryNode} /> })
  return items
}

function featureItems(features: Any[]): SubTabItem[] {
  return [...features]
    .sort((a, b) => (a.level || 0) - (b.level || 0))
    .map((f, i) => ({
      id: `f${i}`,
      label: `${clean(f.name)} · ${f.level}`,
      content: (
        <div className="space-y-2">
          <p className="text-xs text-muted">Nível {f.level}{f.source ? ` · ${f.source}` : ""}</p>
          <EntryRenderer entries={f.entries} />
        </div>
      ),
    }))
}

export function FeaturesTab() {
  const { char, cls, level } = useSheet()
  const backgrounds = useLoad(loadBackgrounds)

  const tabs = useMemo(() => {
    const out: { id: string; title: string; items: SubTabItem[]; hint?: ReactNode }[] = []

    const classFeatures = (cls?.features || []).filter((f: Any) => (f.level || 1) <= level)
    out.push({ id: "classe", title: "Classe", items: featureItems(classFeatures) })

    const sub = (cls?.subclasses || []).find((s: Any) => s.name === char.subclass && (!char.subclassSource || s.source === char.subclassSource))
    const subFeatures = sub ? (cls?.subclassFeatures || []).filter((f: Any) => f.subclassShortName === sub.shortName && f.subclassSource === sub.source && (f.level || 1) <= level) : []
    out.push({ id: "subclasse", title: "Subclasse", items: featureItems(subFeatures), hint: !char.subclass ? "Nenhuma subclasse escolhida ainda. Escolha ao subir de nível." : undefined })

    out.push({ id: "raca", title: "Raça", items: splitEntries(char.race?.entries) })

    const bgName = typeof char.background === "string" ? char.background : char.background?.name
    const bg = (backgrounds.value || []).find((b: Any) => b.name === bgName && (!char.backgroundSource || b.source === char.backgroundSource)) || (backgrounds.value || []).find((b: Any) => b.name === bgName)
    out.push({ id: "antecedente", title: "Antecedente", items: splitEntries(bg?.entries ?? (typeof char.background === "object" ? char.background?.entries : undefined)) })

    const feats = ((Array.isArray(char.feats) ? char.feats : []) as unknown[]).map((f) => (typeof f === "string" ? { name: f } : f)).filter(Boolean) as Any[]
    out.push({ id: "talentos", title: "Talentos", items: feats.map((f, i) => ({ id: `t${i}`, label: clean(f.name), content: f.entries ? <EntryRenderer entries={f.entries} /> : <p className="text-muted">Sem descrição.</p> })) })

    return out
  }, [cls, char, level, backgrounds.value])

  const visible = tabs.filter((t) => t.items.length > 0 || t.id === "subclasse" && !char.subclass && (cls?.subclasses || []).length > 0)
  if (visible.length === 0) return <p className="text-sm text-muted">Sem características.</p>

  return (
    <SubTabs testId="features-top" items={visible.map((t) => ({
      id: t.id,
      label: `${t.title} (${t.items.length})`,
      content: t.items.length ? <SubTabs testId={`features-${t.id}`} level={1} items={t.items} /> : <p className="text-muted">{t.hint || "Sem características."}</p>,
    }))} />
  )
}
