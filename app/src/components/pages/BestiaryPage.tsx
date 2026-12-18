/**
 * Página de Bestiário - baseada no 5etools antigo
 * Com filtros avançados, ordenação e persistência de estado
 */

import { useMemo, useState, useEffect, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  List, LayoutGrid, Search, ChevronLeft, ChevronRight,
  Filter, X, SlidersHorizontal, ArrowUpDown, Loader2
} from "lucide-react"
import { DataListTable, DataListCards, ListColumn } from "@/components/data/list-renderer"
import { useDataSet } from "@/hooks/useDataSet"
import { Parser } from "@/utils/parser"
import { formatSource, stripMarkup, truncate } from "@/utils/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import type { Monster } from "@/types"

const PAGE_SIZE = 50

interface MonsterRow extends Monster {
  entries?: string[]
  headerEntries?: string[]
}

// Opções de filtro pré-definidas
const SIZE_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "T", label: "Minúsculo (T)" },
  { value: "S", label: "Pequeno (P)" },
  { value: "M", label: "Médio (M)" },
  { value: "L", label: "Grande (G)" },
  { value: "H", label: "Enorme (En)" },
  { value: "G", label: "Gigantesco (Gg)" },
]

const TYPE_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "aberration", label: "Aberração" },
  { value: "beast", label: "Besta" },
  { value: "celestial", label: "Celestial" },
  { value: "construct", label: "Construto" },
  { value: "dragon", label: "Dragão" },
  { value: "elemental", label: "Elemental" },
  { value: "fey", label: "Fada" },
  { value: "fiend", label: "Demônio" },
  { value: "giant", label: "Gigante" },
  { value: "humanoid", label: "Humanoide" },
  { value: "monstrosity", label: "Monstruosidade" },
  { value: "ooze", label: "Gosma" },
  { value: "plant", label: "Planta" },
  { value: "undead", label: "Morto-vivo" },
]

const ALIGNMENT_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "LG", label: "Leal Bom" },
  { value: "NG", label: "Neutro Bom" },
  { value: "CG", label: "Caótico Bom" },
  { value: "LN", label: "Leal Neutro" },
  { value: "N", label: "Neutro" },
  { value: "CN", label: "Caótico Neutro" },
  { value: "LE", label: "Leal Mau" },
  { value: "NE", label: "Neutro Mau" },
  { value: "CE", label: "Caótico Mau" },
  { value: "U", label: "Não Definido" },
]

const ENVIRONMENT_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "arctic", label: "Ártico" },
  { value: "coastal", label: "Costeiro" },
  { value: "desert", label: "Deserto" },
  { value: "farmland", label: "Fazenda" },
  { value: "forest", label: "Floresta" },
  { value: "grassland", label: "Planície" },
  { value: "hill", label: "Colina" },
  { value: "mountain", label: "Montanha" },
  { value: "planar", label: "Planar" },
  { value: "swamp", label: "Pântano" },
  { value: "underdark", label: "Soterrâneo" },
  { value: "underwater", label: "Subaquático" },
  { value: "urban", label: "Urbano" },
]

const SORT_OPTIONS = [
  { value: "name", label: "Nome (A-Z)" },
  { value: "-name", label: "Nome (Z-A)" },
  { value: "cr", label: "CR (Menor)" },
  { value: "-cr", label: "CR (Maior)" },
  { value: "size", label: "Tamanho" },
  { value: "type", label: "Tipo" },
  { value: "source", label: "Fonte" },
]

function crToNumber(cr: number | string): number {
  if (typeof cr === "number") return cr
  const str = String(cr).trim()
  if (str.includes("/")) {
    const [num, den] = str.split("/").map(Number)
    return num / den
  }
  return Number(str) || 0
}

function sizeToOrder(size: string | string[]): number {
  const sizes = Array.isArray(size) ? size : [size]
  const order: Record<string, number> = { T: 1, S: 2, M: 3, L: 4, H: 5, G: 6 }
  return Math.max(...sizes.map(s => order[s] || 0))
}

export function BestiaryPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [viewType, setViewType] = useState<"list" | "cards">("cards")
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState("")

  // Filtros avançados
  const [crMin, setCrMin] = useState("")
  const [crMax, setCrMax] = useState("")
  const [sizeFilter, setSizeFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [alignmentFilter, setAlignmentFilter] = useState("")
  const [environmentFilter, setEnvironmentFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("")
  const [sortBy, setSortBy] = useState("name")

  const { items, loading, error } = useDataSet<MonsterRow>("bestiary")

  // Sincronizar estado com URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams)
    const newSearch = params.get("q") || ""
    const newCrMin = params.get("crMin") || ""
    const newCrMax = params.get("crMax") || ""
    const newSize = params.get("size") || ""
    const newType = params.get("type") || ""
    const newAlignment = params.get("alignment") || ""
    const newEnvironment = params.get("env") || ""
    const newSource = params.get("source") || ""
    const newSort = params.get("sort") || "name"
    const newPage = parseInt(params.get("page") || "1", 10)
    const newView = params.get("view") || "cards"

    setSearch(newSearch)
    setCrMin(newCrMin)
    setCrMax(newCrMax)
    setSizeFilter(newSize)
    setTypeFilter(newType)
    setAlignmentFilter(newAlignment)
    setEnvironmentFilter(newEnvironment)
    setSourceFilter(newSource)
    setSortBy(newSort)
    setPage(newPage)
    setViewType(newView as "list" | "cards")
  }, [searchParams])

  const updateUrl = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set("q", search)
    if (crMin) params.set("crMin", crMin)
    if (crMax) params.set("crMax", crMax)
    if (sizeFilter) params.set("size", sizeFilter)
    if (typeFilter) params.set("type", typeFilter)
    if (alignmentFilter) params.set("alignment", alignmentFilter)
    if (environmentFilter) params.set("env", environmentFilter)
    if (sourceFilter) params.set("source", sourceFilter)
    if (sortBy !== "name") params.set("sort", sortBy)
    if (page > 1) params.set("page", String(page))
    if (viewType !== "cards") params.set("view", viewType)
    setSearchParams(params, { replace: true })
  }, [search, crMin, crMax, sizeFilter, typeFilter, alignmentFilter, environmentFilter, sourceFilter, sortBy, page, viewType, setSearchParams])

  useEffect(() => {
    updateUrl()
  }, [updateUrl])

  const resetPage = useCallback(() => setPage(1), [])

  const clearFilters = () => {
    setSearch("")
    setCrMin("")
    setCrMax("")
    setSizeFilter("")
    setTypeFilter("")
    setAlignmentFilter("")
    setEnvironmentFilter("")
    setSourceFilter("")
    setPage(1)
  }

  const hasActiveFilters = search || crMin || crMax || sizeFilter || typeFilter || alignmentFilter || environmentFilter || sourceFilter

  const filteredMonsters = useMemo(() => {
    if (!items) return []
    let result = items

    // Busca textual
    if (search.trim()) {
      const q = search.toLocaleLowerCase("pt-BR").trim()
      result = result.filter((m) => {
        const preview = stripMarkup(m.entries?.[0] || "")
        return [
          m.name.toLocaleLowerCase("pt-BR"),
          m.source.toLocaleLowerCase("pt-BR"),
          preview.toLocaleLowerCase("pt-BR"),
        ].some((v) => v.includes(q))
      })
    }

    // Filtro CR
    if (crMin !== "") {
      const min = Number(crMin)
      result = result.filter(m => crToNumber(m.cr) >= min)
    }
    if (crMax !== "") {
      const max = Number(crMax)
      result = result.filter(m => crToNumber(m.cr) <= max)
    }

    // Filtro Tamanho
    if (sizeFilter) {
      result = result.filter(m => {
        const sizes = Array.isArray(m.size) ? m.size : [m.size]
        return sizes.includes(sizeFilter)
      })
    }

    // Filtro Tipo
    if (typeFilter) {
      result = result.filter(m => m.type === typeFilter)
    }

    // Filtro Alinhamento
    if (alignmentFilter) {
      result = result.filter(m => m.alignment?.includes(alignmentFilter))
    }

    // Filtro Ambiente
    if (environmentFilter) {
      result = result.filter(m => m.environment?.includes(environmentFilter))
    }

    // Filtro Fonte
    if (sourceFilter) {
      result = result.filter(m => m.source === sourceFilter)
    }

    // Ordenação
    result = [...result].sort((a, b) => {
      const desc = sortBy.startsWith("-")
      const field = desc ? sortBy.slice(1) : sortBy
      let aVal: any, bVal: any

      switch (field) {
        case "cr":
          aVal = crToNumber(a.cr)
          bVal = crToNumber(b.cr)
          break
        case "size":
          aVal = sizeToOrder(a.size)
          bVal = sizeToOrder(b.size)
          break
        case "type":
          aVal = a.type
          bVal = b.type
          break
        case "source":
          aVal = a.source
          bVal = b.source
          break
        case "name":
        default:
          aVal = a.name.toLocaleLowerCase("pt-BR")
          bVal = b.name.toLocaleLowerCase("pt-BR")
      }

      if (aVal < bVal) return desc ? 1 : -1
      if (aVal > bVal) return desc ? -1 : 1
      return 0
    })

    return result
  }, [items, search, crMin, crMax, sizeFilter, typeFilter, alignmentFilter, environmentFilter, sourceFilter, sortBy])

  // Extrair fontes únicas para o filtro de fonte
  const availableSources = useMemo(() => {
    if (!items) return []
    const sources = new Set(items.map(m => m.source).filter(Boolean))
    return Array.from(sources).sort().map(s => ({ value: s, label: s }))
  }, [items])

  const totalPages = Math.max(1, Math.ceil(filteredMonsters.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filteredMonsters.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (loading) {
    return (
      <div className="page-container flex h-96 flex-col items-center justify-center text-muted">
        <Loader2 className="mb-2 size-8 animate-spin text-accent" />
        Carregando bestiário…
      </div>
    )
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
    { key: "cr", label: "CR", css: "ve-col-1-5 px-1 ve-text-center", colStyle: "text-center" },
    { key: "size", label: "Tamanho", css: "ve-col-1-6 px-1 ve-text-center", colStyle: "text-center" },
    { key: "type", label: "Tipo", css: "ve-col-1-8 px-1 ve-text-center", colStyle: "text-center" },
    { key: "alignment", label: "Alinhamento", css: "ve-col-3-2 pl-1 pr-0 ve-text-right", colStyle: "text-right" },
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
              onChange={(e) => { setSearch(e.target.value); resetPage() }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={`rounded-md px-3 py-2 flex items-center gap-2 ${showFilters || hasActiveFilters ? "bg-white/10 text-fg" : "text-muted hover:bg-white/5"}`}
            >
              <Filter className="size-4" />
              Filtros
              {hasActiveFilters && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-accent/20 text-accent">
                  {[
                    search && 1, crMin && 1, crMax && 1, sizeFilter && 1, typeFilter && 1,
                    alignmentFilter && 1, environmentFilter && 1, sourceFilter && 1
                  ].filter(Boolean).length}
                </span>
              )}
            </Button>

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

      {/* Painel de Filtros Avançados */}
      {showFilters && (
        <div className="border border-white/10 rounded-lg p-4 bg-white/5 animate-slide-down">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <SlidersHorizontal className="size-5" />
              Filtros Avançados
            </h2>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-1 size-3" /> Limpar
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {/* Busca */}
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
              <label className="block text-xs font-medium text-muted mb-1">Busca textual</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input
                  className="input pl-9"
                  type="search"
                  value={search}
                  placeholder="Nome, fonte, descrição…"
                  onChange={(e) => { setSearch(e.target.value); resetPage() }}
                />
              </div>
            </div>

            {/* CR Mín */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">CR Mín</label>
              <input
                className="input"
                type="number"
                step="0.125"
                min="0"
                max="30"
                value={crMin}
                placeholder="0"
                onChange={(e) => { setCrMin(e.target.value); resetPage() }}
              />
            </div>

            {/* CR Máx */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">CR Máx</label>
              <input
                className="input"
                type="number"
                step="0.125"
                min="0"
                max="30"
                value={crMax}
                placeholder="30"
                onChange={(e) => { setCrMax(e.target.value); resetPage() }}
              />
            </div>

            {/* Tamanho */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Tamanho</label>
              <Select
                value={sizeFilter}
                onChange={(v) => { setSizeFilter(v); resetPage() }}
                options={SIZE_OPTIONS}
              />
            </div>

            {/* Tipo */}
            <div className="lg:col-span-2 xl:col-span-2">
              <label className="block text-xs font-medium text-muted mb-1">Tipo</label>
              <Select
                value={typeFilter}
                onChange={(v) => { setTypeFilter(v); resetPage() }}
                options={TYPE_OPTIONS}
              />
            </div>

            {/* Alinhamento */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Alinhamento</label>
              <Select
                value={alignmentFilter}
                onChange={(v) => { setAlignmentFilter(v); resetPage() }}
                options={ALIGNMENT_OPTIONS}
              />
            </div>

            {/* Ambiente */}
            <div className="lg:col-span-2 xl:col-span-2">
              <label className="block text-xs font-medium text-muted mb-1">Ambiente</label>
              <Select
                value={environmentFilter}
                onChange={(v) => { setEnvironmentFilter(v); resetPage() }}
                options={ENVIRONMENT_OPTIONS}
              />
            </div>

            {/* Fonte */}
            <div className="lg:col-span-2 xl:col-span-2">
              <label className="block text-xs font-medium text-muted mb-1">Fonte</label>
              <Select
                value={sourceFilter}
                onChange={(v) => { setSourceFilter(v); resetPage() }}
                options={[{ value: "", label: "Todas" }, ...availableSources]}
              />
            </div>

            {/* Ordenação */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Ordenar por</label>
              <Select
                value={sortBy}
                onChange={(v) => { setSortBy(v); resetPage() }}
                options={SORT_OPTIONS}
              />
            </div>
          </div>

          {/* Resultados */}
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
            <p className="text-sm text-muted">
              {filteredMonsters.length.toLocaleString("pt-BR")} monstro{filteredMonsters.length !== 1 ? "s" : ""} encontrado{filteredMonsters.length !== 1 ? "s" : ""}
            </p>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-1 size-3" /> Limpar todos os filtros
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Resultados - Cards */}
      {viewType === "cards" && (
        <DataListCards<MonsterRow>
          items={currentItems}
          onItemClick={(item) => navigate(`/bestiary/${encodeURIComponent(item.name)}`)}
          renderCardHeader={(item) => (
            <>
              <p className="font-medium text-fg">{item.name}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge variant="ghost" className="text-xs">CR {Parser.formatCR(item.cr)}</Badge>
                <Badge variant="ghost" className="text-xs">{Parser.formatSize(item.size)}</Badge>
                <Badge variant="ghost" className="text-xs text-muted">{Parser.formatAlignment(item.alignment || ["U"])}</Badge>
              </div>
            </>
          )}
          renderCardBody={(item) => (
            <>
              <p className="mt-1 text-xs text-muted">
                {item.type}{item.subtype ? ` (${item.subtype.join(", ")})` : ""}
                {item.alignment ? ` · ${Parser.formatAlignment(item.alignment)}` : ""} ·
                {formatSource(item.source || "")}{item.page != null ? ` p. ${item.page}` : ""}
              </p>
              {item.environment && item.environment.length > 0 && (
                <p className="mt-1 text-xs text-muted">
                  🌍 {item.environment.map(e => e.charAt(0).toUpperCase() + e.slice(1)).join(", ")}
                </p>
              )}
              <p className="mt-2 text-sm text-muted line-clamp-3">{truncate(stripMarkup(item.entries?.[0] || ""), 150)}</p>
            </>
          )}
        />
      )}

      {/* Resultados - Lista/Tabela */}
      {viewType === "list" && (
        <DataListTable<MonsterRow>
          items={currentItems}
          columns={columns as ListColumn<MonsterRow>[]}
          itemKey={(item) => `${item.source}:${item.name}`}
          onItemClick={(item) => navigate(`/bestiary/${encodeURIComponent(item.name)}`)}
          className="mt-4"
        />
      )}

      {/* Estados vazios */}
      {!loading && !error && filteredMonsters.length === 0 && (
        <div className="text-center py-16 border border-white/10 rounded-lg bg-white/5">
          <Search className="mx-auto mb-4 size-12 text-muted" />
          <h3 className="text-lg font-medium text-fg mb-2">Nenhum monstro encontrado</h3>
          <p className="text-muted mb-4">Tente ajustar os filtros ou a busca.</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>
              <X className="mr-2 size-4" /> Limpar filtros
            </Button>
          )}
        </div>
      )}

      {/* Paginação */}
      {filteredMonsters.length > PAGE_SIZE && (
        <nav className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-4">
          <p className="text-sm text-muted">
            Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredMonsters.length)} de {filteredMonsters.length.toLocaleString("pt-BR")}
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
