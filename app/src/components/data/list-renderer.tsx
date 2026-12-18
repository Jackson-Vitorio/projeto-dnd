/**
 * Componentes de renderização baseados no 5etools antigo
 * DataListTable, DataListCards (genéricos seguros)
 */

import { stripMarkup } from "@/utils/render-markup"

export interface ListColumn<T> {
  key: string
  label: string
  css?: string
  colStyle?: string
  render?: (item: T) => React.ReactNode
}

interface HasName {
  name: string
}

function cellContent<T>(item: T, col: ListColumn<T>): React.ReactNode {
  const cell = col.render ? col.render(item) : (item as Record<string, unknown>)[col.key]
  if (typeof cell === "string") return <p className="font-medium text-fg">{cell}</p>
  if (cell === null || cell === undefined) return null
  return cell as React.ReactNode
}

export function DataListTable<T extends HasName>({
  items,
  columns,
  itemKey,
  onItemClick,
  className,
}: {
  items: T[]
  columns: readonly ListColumn<T>[]
  itemKey?: (item: T) => string
  onItemClick?: (item: T) => void
  className?: string
}): React.ReactNode {
  return (
    <div className={`overflow-x-auto rounded-lg border border-white/10 ${className || ""}`}>
      <table className="w-full min-w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-muted">
            {columns.map((col) => (
              <th key={col.key} className="p-3 font-semibold" style={{ textAlign: "left" }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {items.map((item) => (
            <tr
              key={itemKey ? itemKey(item) : item.name}
              className="cursor-pointer transition-colors hover:bg-white/5"
              onClick={() => onItemClick?.(item)}
            >
              {columns.map((col) => (
                <td key={col.key} className="p-3" style={{ textAlign: "left" }}>
                  {cellContent(item, col)}
                </td>
              ))}
            </tr>
          ))}
          {!items.length && (
            <tr>
              <td colSpan={columns.length} className="p-8 text-center text-muted">
                Nenhum resultado encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function DataListCards<T extends HasName>({
  items,
  onItemClick,
  className,
  renderCardHeader,
  renderCardBody,
}: {
  items: T[]
  onItemClick?: (item: T) => void
  className?: string
  renderCardHeader?: (item: T) => React.ReactNode
  renderCardBody?: (item: T) => React.ReactNode
}): React.ReactNode {
  return (
    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className || ""}`}>
      {items.map((item) => (
        <button
          type="button"
          key={item.name}
          onClick={() => onItemClick?.(item)}
          className="card p-4 text-left cursor-pointer hover:bg-white/5 transition-colors"
        >
          {renderCardHeader ? renderCardHeader(item) : <p className="font-medium text-fg">{item.name}</p>}
          {renderCardBody ? renderCardBody(item) : <p className="mt-1 text-xs text-muted">{stripMarkup(String((item as Record<string, unknown> & { entries?: string[] }).entries?.[0] || ""))}</p>}
        </button>
      ))}
      {!items.length && (
        <div className="col-span-full py-10 text-center text-muted">
          Nenhum resultado encontrado.
        </div>
      )}
    </div>
  )
}
