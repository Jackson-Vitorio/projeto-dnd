import { useState, type ReactNode } from "react"

export interface SubTabItem { id: string; label: string; content: ReactNode }

/** Subabas que QUEBRAM LINHA (nunca estouram a largura da tela). Podem ser aninhadas. */
export function SubTabs({ items, level = 0, testId }: { items: SubTabItem[]; level?: number; testId?: string }) {
  const [active, setActive] = useState(items[0]?.id)
  const current = items.find((i) => i.id === active) ?? items[0]
  if (!current) return null
  return (
    <div className="min-w-0 space-y-2" data-testid={testId}>
      <div role="tablist" className="flex flex-wrap gap-1">
        {items.map((it) => (
          <button key={it.id} type="button" role="tab" aria-selected={it.id === current.id} onClick={() => setActive(it.id)}
            className={`max-w-full break-words rounded-lg px-3 py-1.5 text-left text-sm font-medium transition-colors ${it.id === current.id ? (level === 0 ? "bg-accent text-white" : "bg-accent/30 text-fg ring-1 ring-accent") : "bg-white/5 text-fg hover:bg-white/10"}`}>
            {it.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="min-w-0 break-words rounded-lg border border-white/10 bg-white/5 p-3 text-sm">{current.content}</div>
    </div>
  )
}
