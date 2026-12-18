/**
 * Página de Itens - baseada no 5etools antigo
 * Com filtros avançados, ordenação e persistência de estado via URL
 */

import { useMemo, useState, useEffect, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  List, LayoutGrid, Search, ChevronLeft, ChevronRight,
  Filter, X, SlidersHorizontal, Loader2, Package, Gem, Shield, Sword, Scroll
} from "lucide-react"
import { DataListTable, DataListCards, ListColumn } from "@/components/data/list-renderer"
import { useDataSet } from "@/hooks/useDataSet"
import { formatSource, stripMarkup, truncate } from "@/utils/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import type { Item } from "@/types"

const PAGE_SIZE = 50

interface ItemRow extends Item {
  entries?: string[]
  headerEntries?: string[]
}

// Opções de tipo de item (baseadas nos dados reais)
const ITEM_TYPE_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "A", label: "Armadura" },
  { value: "W", label: "Arma" },
  { value: "AT", label: "Ferramenta Artesanal" },
  { value: "AT|XPHB", label: "Ferramenta Artesanal (XPHB)" },
  { value: "EXP|DMG", label: "Explosivo" },
  { value: "FD", label: "Foco Druídico" },
  { value: "G", label: "Equipamento Geral" },
  { value: "GS", label: "Equipamento de Jogo" },
  { value: "HA", label: "Kit de Herborista" },
  { value: "IDG|TDCSR", label: "Item de Guilda" },
  { value: "INS", label: "Instrumento Musical" },
  { value: "LA", label: "Armadura Leve" },
  { value: "M", label: "Armadura Média" },
  { value: "MA", label: "Armadura Pesada" },
  { value: "MNT", label: "Montaria" },
  { value: "OTH", label: "Outro" },
  { value: "P", label: "Poção" },
  { value: "R", label: "Anel" },
  { value: "RD|DMG", label: "Vara" },
  { value: "RG|DMG", label: "Regalia" },
  { value: "S", label: "Escudo" },
  { value: "SC", label: "Cajado" },
  { value: "SCF", label: "Foco Arcano" },
  { value: "SHP", label: "Navio" },
  { value: "T", label: "Tesouro" },
  { value: "TAH", label: "Kit de Ladrão" },
  { value: "TG", label: "Equipamento de Tático" },
  { value: "VEH", label: "Veículo" },
  { value: "WD|DMG", label: "Varinha" },
]

const RARITY_OPTIONS = [
  { value: "", label: "Todas" },
  { value: "common", label: "Comum" },
  { value: "uncommon", label: "Incomum" },
  { value: "rare", label: "Raro" },
  { value: "very rare", label: "Muito Raro" },
  { value: "legendary", label: "Lendário" },
  { value: "artifact", label: "Artefato" },
  { value: "varies", label: "Varia" },
  { value: "none", label: "Nenhuma" },
  { value: "unknown", label: "Desconhecida" },
]

const SORT_OPTIONS = [
  { value: "name", label: "Nome (A-Z)" },
  { value: "-name", label: "Nome (Z-A)" },
  { value: "type", label: "Tipo" },
  { value: "rarity", label: "Raridade" },
  { value: "cost", label: "Custo" },
  { value: "weight", label: "Peso" },
  { value: "source", label: "Fonte" },
]

function getItemTypeLabel(type: string): string {
  const opt = ITEM_TYPE_OPTIONS.find(o => o.value === type)
  return opt?.label || type
}

function getRarityColor(rarity: string): string {
  const colors: Record<string, string> = {
    common: "text-gray-400",
    uncommon: "text-green-400",
    rare: "text-accent",
    "very rare": "text-purple-400",
    legendary: "text-orange-400",
    artifact: "text-red-400",
  }
  return colors[rarity?.toLowerCase()] || "text-muted"
}

function getItemIcon(type: string): React.ReactNode {
  if (type?.startsWith("A") || type === "LA" || type === "M" || type === "MA") return <Shield className="size-3" />
  if (type?.startsWith("W") || type === "RD|DMG" || type === "WD|DMG") return <Sword className="size-3" />
  if (type === "S") return <Shield className="size-3" />
  if (type === "P") return <Gem className="size-3" />
  if (type === "SC" || type === "SCF" || type === "FD") return <Scroll className="size-3" />
  if (type === "R") return <Gem className="size-3" />
  return <Package className="size-3" />
}

export function ItemsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [viewType, setViewType] = useState<"list" | "cards">("cards")
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState("")

  // Filtros avançados
  const [typeFilter, setTypeFilter] = useState("")
  const [rarityFilter, setRarityFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("")
  const [sortBy, setSortBy] = useState("name")
  const [costMin, setCostMin] = useState("")
  const [costMax, setCostMax] = useState("")
  const [weightMin, setWeightMin] = useState("")
  const [weightMax, setWeightMax] = useState("")

  const { items, loading, error } = useDataSet<ItemRow>("items")

  // Sincronizar estado com URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams)
    setSearch(params.get("q") || "")
    setTypeFilter(params.get("type") || "")
    setRarityFilter(params.get("rarity") || "")
    setSourceFilter(params.get("source") || "")
    setSortBy(params.get("sort") || "name")
    setCostMin(params.get("costMin") || "")
    setCostMax(params.get("costMax") || "")
    setWeightMin(params.get("weightMin") || "")
    setWeightMax(params.get("weightMax") || "")
    setPage(parseInt(params.get("page") || "1", 10))
    setViewType((params.get("view") || "cards") as "list" | "cards")
  }, [searchParams])

  const updateUrl = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set("q", search)
    if (typeFilter) params.set("type", typeFilter)
    if (rarityFilter) params.set("rarity", rarityFilter)
    if (sourceFilter) params.set("source", sourceFilter)
    if (sortBy !== "name") params.set("sort", sortBy)
    if (costMin) params.set("costMin", costMin)
    if (costMax) params.set("costMax", costMax)
    if (weightMin) params.set("weightMin", weightMin)
    if (weightMax) params.set("weightMax", weightMax)
    if (page > 1) params.set("page", String(page))
    if (viewType !== "cards") params.set("view", viewType)
    setSearchParams(params, { replace: true })
  }, [search, typeFilter, rarityFilter, sourceFilter, sortBy, costMin, costMax, weightMin, weightMax, page, viewType, setSearchParams])

  useEffect(() => {
    updateUrl()
  }, [updateUrl])

  const resetPage = useCallback(() => setPage(1), [])

  const clearFilters = () => {
    setSearch("")
    setTypeFilter("")
    setRarityFilter("")
    setSourceFilter("")
    setCostMin("")
    setCostMax("")
    setWeightMin("")
    setWeightMax("")
    setPage(1)
  }

  const hasActiveFilters = search || typeFilter || rarityFilter || sourceFilter || costMin || costMax || weightMin || weightMax

  // Extrair fontes únicas
  const availableSources = useMemo(() => {
    if (!items) return []
    const sources = new Set(items.map(i => i.source).filter(Boolean))
    return Array.from(sources).sort().map(s => ({ value: s, label: s }))
  }, [items])

  const filteredItems = useMemo(() => {
    if (!items) return []
    let result = items

    // Busca textual
    if (search.trim()) {
      const q = search.toLocaleLowerCase("pt-BR").trim()
      result = result.filter((i) => {
        const preview = stripMarkup(i.entries?.[0] || "")
        return [
          i.name.toLocaleLowerCase("pt-BR"),
          i.source.toLocaleLowerCase("pt-BR"),
          preview.toLocaleLowerCase("pt-BR"),
        ].some((v) => v.includes(q))
      })
    }

    // Filtro Tipo
    if (typeFilter) {
      result = result.filter(i => i.type === typeFilter)
    }

    // Filtro Raridade
    if (rarityFilter) {
      result = result.filter(i => (i.rarity || "").toLowerCase() === rarityFilter.toLowerCase())
    }

    // Filtro Fonte
    if (sourceFilter) {
      result = result.filter(i => i.source === sourceFilter)
    }

    // Filtro Custo
    if (costMin !== "") {
      const min = Number(costMin)
      result = result.filter(i => (i.cost?.amount || 0) >= min)
    }
    if (costMax !== "") {
      const max = Number(costMax)
      result = result.filter(i => (i.cost?.amount || 0) <= max)
    }

    // Filtro Peso
    if (weightMin !== "") {
      const min = Number(weightMin)
      result = result.filter(i => (i.weight || 0) >= min)
    }
    if (weightMax !== "") {
      const max = Number(weightMax)
      result = result.filter(i => (i.weight || 0) <= max)
    }

    // Ordenação
    result = [...result].sort((a, b) => {
      const desc = sortBy.startsWith("-")
      const field = desc ? sortBy.slice(1) : sortBy
      let aVal: any, bVal: any

      switch (field) {
        case "type":
          aVal = getItemTypeLabel(a.type)
          bVal = getItemTypeLabel(b.type)
          break
        case "rarity":
          const rarityOrder: Record<string, number> = { common: 1, uncommon: 2, rare: 3, "very rare": 4, legendary: 5, artifact: 6 }
          aVal = rarityOrder[(a.rarity || "").toLowerCase()] || 0
          bVal = rarityOrder[(b.rarity || "").toLowerCase()] || 0
          break
        case "cost":
          aVal = a.cost?.amount || 0
          bVal = b.cost?.amount || 0
          break
        case "weight":
          aVal = a.weight || 0
          bVal = b.weight || 0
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
  }, [items, search, typeFilter, rarityFilter, sourceFilter, sortBy, costMin, costMax, weightMin, weightMax])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (loading) {
    return (
      <div className="page-container flex h-96 flex-col items-center justify-center text-muted">
        <Loader2 className="mb-2 size-8 animate-spin text-accent" />
        Carregando itens…
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">Erro ao carregar itens</h1>
        <p className="mt-2 text-muted">{error}</p>
      </div>
    )
  }

  const columns = [
    { key: "name", label: "Nome", css: "bold ve-col-3-2 pl-0 pr-1" },
    { key: "type", label: "Tipo", css: "ve-col-1-5 px-1 ve-text-center", colStyle: "text-center" },
    { key: "rarity", label: "Raridade", css: "ve-col-1-6 px-1 ve-text-center", colStyle: "text-center" },
    { key: "cost", label: "Custo", css: "ve-col-1-8 px-1 ve-text-right", colStyle: "text-right" },
    { key: "weight", label: "Peso", css: "ve-col-3-2 pl-1 pr-0 ve-text-right", colStyle: "text-right" },
  ]

  return (
    <div className="page-container space-y-4">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Itens</h1>
          <p className="text-muted">Armas, armaduras, equipamentos e itens mágicos de D&D 5ª edição.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              type="search"
              value={search}
              placeholder="Buscar itens…"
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
                    search && 1, typeFilter && 1, rarityFilter && 1, sourceFilter && 1,
                    costMin && 1, costMax && 1, weightMin && 1, weightMax && 1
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

            {/* Tipo */}
            <div className="lg:col-span-2 xl:col-span-2">
              <label className="block text-xs font-medium text-muted mb-1">Tipo</label>
              <Select
                value={typeFilter}
                onChange={(v) => { setTypeFilter(v); resetPage() }}
                options={ITEM_TYPE_OPTIONS}
              />
            </div>

            {/* Raridade */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Raridade</label>
              <Select
                value={rarityFilter}
                onChange={(v) => { setRarityFilter(v); resetPage() }}
                options={RARITY_OPTIONS}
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

            {/* Custo Mín */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Custo Mín (PO)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={costMin}
                placeholder="0"
                onChange={(e) => { setCostMin(e.target.value); resetPage() }}
              />
            </div>

            {/* Custo Máx */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Custo Máx (PO)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={costMax}
                placeholder="10000"
                onChange={(e) => { setCostMax(e.target.value); resetPage() }}
              />
            </div>

            {/* Peso Mín */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Peso Mín (lb)</label>
              <input
                className="input"
                type="number"
                step="0.1"
                min="0"
                value={weightMin}
                placeholder="0"
                onChange={(e) => { setWeightMin(e.target.value); resetPage() }}
              />
            </div>

            {/* Peso Máx */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Peso Máx (lb)</label>
              <input
                className="input"
                type="number"
                step="0.1"
                min="0"
                value={weightMax}
                placeholder="100"
                onChange={(e) => { setWeightMax(e.target.value); resetPage() }}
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
              {filteredItems.length.toLocaleString("pt-BR")} item{filteredItems.length !== 1 ? "s" : ""} encontrado{filteredItems.length !== 1 ? "s" : ""}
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
        <DataListCards<ItemRow>
          items={currentItems}
          onItemClick={(item) => navigate(`/items/${encodeURIComponent(item.name)}`)}
          renderCardHeader={(item) => (
            <>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5 text-accent">{getItemIcon(item.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-fg truncate">{item.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {item.rarity && (
                      <Badge variant="ghost" className={`text-xs ${getRarityColor(item.rarity)}`}>
                        {item.rarity.charAt(0).toUpperCase() + item.rarity.slice(1)}
                      </Badge>
                    )}
                    <Badge variant="ghost" className="text-xs">{getItemTypeLabel(item.type)}</Badge>
                  </div>
                </div>
              </div>
            </>
          )}
          renderCardBody={(item) => (
            <>
              <p className="mt-1 text-xs text-muted">
                {formatSource(item.source || "")}{item.page != null ? ` · p. ${item.page}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
                {item.cost && item.cost.amount && (
                  <span>💰 {item.cost.amount.toLocaleString("pt-BR")} {item.cost.denomination}</span>
                )}
                {item.weight != null && (
                  <span>⚖️ {item.weight} lb</span>
                )}
                {item.ac != null && (
                  <span>🛡️ CA {item.ac}</span>
                )}
                {item.dmg1 && (
                  <span>⚔️ {item.dmg1}{item.dmgType ? ` ${item.dmgType}` : ""}</span>
                )}
                {item.range && (
                  <span>📏 {item.range.normal}/{item.range.long} ft</span>
                )}
                {item.properties && item.properties.length > 0 && (
                  <span>✨ {item.properties.join(", ")}</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted line-clamp-3">{truncate(stripMarkup(item.entries?.[0] || ""), 150)}</p>
            </>
          )}
        />
      )}

      {/* Resultados - Lista/Tabela */}
      {viewType === "list" && (
        <DataListTable<ItemRow>
          items={currentItems}
          columns={columns as ListColumn<ItemRow>[]}
          itemKey={(item) => `${item.source}:${item.name}`}
          onItemClick={(item) => navigate(`/items/${encodeURIComponent(item.name)}`)}
          className="mt-4"
        />
      )}

      {/* Estados vazios */}
      {!loading && !error && filteredItems.length === 0 && (
        <div className="text-center py-16 border border-white/10 rounded-lg bg-white/5">
          <Search className="mx-auto mb-4 size-12 text-muted" />
          <h3 className="text-lg font-medium text-fg mb-2">Nenhum item encontrado</h3>
          <p className="text-muted mb-4">Tente ajustar os filtros ou a busca.</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>
              <X className="mr-2 size-4" /> Limpar filtros
            </Button>
          )}
        </div>
      )}

      {/* Paginação */}
      {filteredItems.length > PAGE_SIZE && (
        <nav className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-4">
          <p className="text-sm text-muted">
            Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredItems.length)} de {filteredItems.length.toLocaleString("pt-BR")}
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
