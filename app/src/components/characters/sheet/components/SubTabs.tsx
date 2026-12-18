import { useState, type ReactNode } from "react"

interface SubTabsProps {
  items: { label: string; content: ReactNode }[]
}

export function SubTabs({ items }: SubTabsProps) {
  const [active, setActive] = useState(0)
  return (
    <div className="space-y-3">
      <div className="flex gap-1 overflow-x-auto pb-1">
        {items.map((it, i) => (
          <button key={i} type="button" onClick={() => setActive(i)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border border-transparent transition-colors ${active === i ? 'bg-accent text-white' : 'bg-white/5 text-fg border-b-2 border-white/10'}`}>
            {it.label}
          </button>
        ))}
      </div>
      <div className="border border-white/10 rounded-lg p-3 bg-white/5 max-h-96 overflow-y-auto text-sm">
        {items[active]?.content}
      </div>
    </div>
  )
}