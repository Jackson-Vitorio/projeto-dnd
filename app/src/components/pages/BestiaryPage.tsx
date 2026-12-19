/**
 * Página de Bestiário - baseada no 5etools antigo
 */

import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { List, LayoutGrid, Search, ChevronLeft, ChevronRight } from "lucide-react"
import { DataListTable, DataListCards, ListColumn } from "@/components/data/list-renderer"
import { useDataSet } from "@/hooks/useDataSet"
import { formatAlignmentValue, formatCRValue, formatMonsterType, formatSizeValue } from "@/utils/monster"
import { formatSource, stripMarkup, truncate } from "@/utils/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Monster } from "@/types"

const PAGE_SIZE = 50

/** type/cr/size/alignment do 5etools podem ser objetos; entries podem ter objetos. */
type MonsterRow = Omit<Monster, "type" | "cr" | "size" | "alignment"> & {
  type?: unknown
  cr?: unknown
  size?: unknown
  alignment?: unknown
  entries?: unknown[]
  headerEntries?: unknown[]
}

export function BestiaryPage() {
  const navigate = useNavigate()
  const [viewType, setViewType] = useState<"list" | "cards">("cards")
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const { items, loading, error } = useDataSet<MonsterRow>("bestiary")

  const filteredMonsters = useMemo(() => {
    if (!items) return []
    let result = items

    if (search.trim()) {
      const q = search.toLocaleLowerCase("pt-BR").trim()
      result = result.filter((m) => {
        const preview = stripMarkup(m.entries?.[0] || "")
        return [
          m.name.toLocaleLowerCase("pt-BR"),
          (m.source || "").toLocaleLowerCase("pt-BR"),
          preview.toLocaleLowerCase("pt-BR"),
        ].some((v) => v.includes(q))
      })
    }

    return result
  }, [items, search])

  const totalPages = Math.max(1, Math.ceil(filteredMonsters.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filteredMonsters.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (loading) {
    return <div className="page-container flex h-96 flex-col items-center justify-center text-muted">Carregando bestiário…</div>
  }

  if (error) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">Erro ao carregar bestiário</h1>
        <p className="mt-2 text-muted">{error}</p>
      </div>
    )
  }

  const columns = [
    { key: "name", label: "Nome", css: "bold ve-col-3-2 pl-0 pr-1" },
    { key: "cr", label: "CR", css: "ve-col-1-5 px-1 ve-text-center", colStyle: "text-center", render: (m: MonsterRow) => formatCRValue(m.cr) },
    { key: "size", label: "Tamanho", css: "ve-col-1-6 px-1 ve-text-center", colStyle: "text-center", render: (m: MonsterRow) => formatSizeValue(m.size) },
    { key: "type", label: "Tipo", css: "ve-col-1-8 px-1 ve-text-center", colStyle: "text-center", render: (m: MonsterRow) => formatMonsterType(m.type) },
    { key: "alignment", label: "Alinhamento", css: "ve-col-3-2 pl-1 pr-0 ve-text-right", colStyle: "text-right", render: (m: MonsterRow) => formatAlignmentValue(m.alignment) || "—" },
  ]

  return (
    <div className="page-container space-y-4">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bestiário</h1>
          <p className="text-muted">Monstros e criaturas para suas aventuras de D&D 5ª edição.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              type="search"
              value={search}
              placeholder="Buscar monstros…"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewType("list")}
              className={`rounded-md px-3 py-2 ${viewType === "list" ? "bg-white/10 text-fg" : "text-muted hover:bg-white/5"}`}
            >
              <List className="mr-2 size-4" /> Lista
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewType("cards")}
              className={`rounded-md px-3 py-2 ${viewType === "cards" ? "bg-white/10 text-fg" : "text-muted hover:bg-white/5"}`}
            >
              <LayoutGrid className="mr-2 size-4" /> Cards
            </Button>
          </div>
        </div>
      </header>

      {viewType === "cards" && (
        <DataListCards<MonsterRow>
          items={currentItems}
          onItemClick={(item) => navigate(`/bestiary/${encodeURIComponent(item.name)}`)}
          renderCardHeader={(item) => (
            <>
              <p className="font-medium text-fg">{item.name}</p>
              <div className="mt-1 flex gap-2">
                <Badge variant="ghost" className="text-xs">CR {formatCRValue(item.cr)}</Badge>
                <Badge variant="ghost" className="text-xs">{formatSizeValue(item.size)}</Badge>
              </div>
            </>
          )}
          renderCardBody={(item) => (
            <>
              <p className="mt-1 text-xs text-muted">
                {formatMonsterType(item.type)}{formatAlignmentValue(item.alignment) ? ` · ${formatAlignmentValue(item.alignment)}` : ""} ·
                {formatSource(item.source || "")}{item.page != null ? ` p. ${item.page}` : ""}
              </p>
              <p className="mt-2 text-sm text-muted line-clamp-3">{truncate(stripMarkup(item.entries?.[0] || ""), 150)}</p>
            </>
          )}
        />
      )}

      {viewType === "list" && (
        <DataListTable<MonsterRow>
          items={currentItems}
          columns={columns as ListColumn<MonsterRow>[]}
          itemKey={(item) => `${item.source}:${item.name}`}
          onItemClick={(item) => navigate(`/bestiary/${encodeURIComponent(item.name)}`)}
          className="mt-4"
        />
      )}

      {filteredMonsters.length > PAGE_SIZE && (
        <nav className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
          <p className="text-sm text-muted">
            Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredMonsters.length)} de {filteredMonsters.length}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm text-muted px-2">{currentPage} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  )
}
