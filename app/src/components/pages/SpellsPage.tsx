/**
 * Página de Spells (Magias) - baseada no 5etools antigo
 * Com cards, tabela, filtros avançados, busca e hover preview
 */

import { useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { List, LayoutGrid, Search, ChevronLeft, ChevronRight } from "lucide-react"
import { DataListTable, DataListCards, ListColumn } from "@/components/data/list-renderer"
import { useDataSet } from "@/hooks/useDataSet"
import { isDataSetName } from "@/utils/data"
import { Parser } from "@/utils/parser"
import { formatSource, stripMarkup, truncate } from "@/utils/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Spell } from "@/types"

const PAGE_SIZE = 50

interface SpellRow extends Spell {
  entries?: string[]
  headerEntries?: string[]
}

export function SpellsPage() {
  const { dataset = "spells" } = useParams<{ dataset: string }>()
  const navigate = useNavigate()
  const [viewType, setViewType] = useState<"list" | "cards">("cards")
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const validDataset = isDataSetName(dataset) ? dataset : undefined
  const { items, loading, error } = useDataSet<SpellRow>(validDataset)

  const filteredSpells = useMemo(() => {
    if (!items) return []
    let result = items

    if (search.trim()) {
      const q = search.toLocaleLowerCase("pt-BR").trim()
      result = result.filter((s) => {
        const preview = stripMarkup(s.entries?.[0] || "")
        return [
          s.name.toLocaleLowerCase("pt-BR"),
          (s.source || "").toLocaleLowerCase("pt-BR"),
          preview.toLocaleLowerCase("pt-BR"),
        ].some((v) => v.includes(q))
      })
    }

    return result
  }, [items, search])

  const totalPages = Math.max(1, Math.ceil(filteredSpells.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filteredSpells.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (loading) {
    return <div className="page-container flex h-96 flex-col items-center justify-center text-muted">Carregando magias…</div>
  }

  if (error) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">Erro ao carregar magias</h1>
        <p className="mt-2 text-muted">{error}</p>
      </div>
    )
  }

  const columns = [
    { key: "name", label: "Nome", css: "bold ve-col-3-2 pl-0 pr-1" },
    { key: "level", label: "Nível", css: "capitalize ve-col-1-5 px-1 ve-text-center", colStyle: "text-center" },
    { key: "school", label: "Escola", css: "capitalize ve-col-1-6 px-1 ve-text-center", colStyle: "text-center" },
    { key: "time", label: "Tempo", css: "ve-col-1-8 px-1 ve-text-center", colStyle: "text-center" },
    { key: "range", label: "Alcance", css: "range ve-col-3-2 pl-1 pr-0 ve-text-right", colStyle: "text-right" },
  ]

  return (
    <div className="page-container space-y-4">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Magias</h1>
          <p className="text-muted">Consulte o catálogo completo de magias de D&D 5ª edição.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              type="search"
              value={search}
              placeholder="Buscar magias…"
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
        <DataListCards<SpellRow>
          items={currentItems}
          onItemClick={(item) => navigate(`/${dataset}/${encodeURIComponent(String(item.name))}`)}
          renderCardHeader={(item) => (
            <>
              <p className="font-medium text-fg">{item.name}</p>
              <Badge variant="ghost" className="mt-1 mb-1">
                {Parser.spSchoolAndSubschoolsAbvsToFull(String(item.school || ""))} ·
                {item.level === 0 ? "Truque" : `Nível ${item.level}`}
              </Badge>
            </>
          )}
          renderCardBody={(item) => (
            <>
              <p className="mt-1 text-xs text-muted">
                {formatSource(String(item.source || ""))}{item.page != null ? ` · p. ${item.page}` : ""}
              </p>
              <p className="mt-2 text-sm text-muted line-clamp-3">{truncate(stripMarkup(String(item.entries?.[0] || "")), 150)}</p>
            </>
          )}
        />
      )}

      {viewType === "list" && (
        <DataListTable<SpellRow>
          items={currentItems}
          columns={columns as unknown as ListColumn<SpellRow>[]}
          itemKey={(item) => `${String(item.source)}:${String(item.name)}`}
          onItemClick={(item) => navigate(`/${dataset}/${encodeURIComponent(String(item.name))}`)}
          className="mt-4"
        />
      )}

      {filteredSpells.length > PAGE_SIZE && (
        <nav className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
          <p className="text-sm text-muted">
            Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredSpells.length)} de {filteredSpells.length}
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
