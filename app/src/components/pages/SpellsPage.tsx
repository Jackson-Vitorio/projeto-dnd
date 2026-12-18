/**
 * Página de Magias (Spells) - baseada no 5etools antigo
 * Com filtros avançados, ordenação e persistência de estado via URL
 */

import { useMemo, useState, useEffect, useCallback } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import {
  List, LayoutGrid, Search, ChevronLeft, ChevronRight,
  Filter, X, SlidersHorizontal, Loader2, Sparkles, Zap, Brain, Eye, Clock, Target, Skull, Shield
} from "lucide-react"
import { DataListTable, DataListCards, ListColumn } from "@/components/data/list-renderer"
import { useDataSet } from "@/hooks/useDataSet"
import { isDataSetName } from "@/utils/data"
import { Parser } from "@/utils/parser"
import { formatSource, stripMarkup, truncate } from "@/utils/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import type { Spell } from "@/types"

const PAGE_SIZE = 50

interface SpellRow extends Spell {
  entries?: string[]
  headerEntries?: string[]
}

// Opções de escola de magia
const SCHOOL_OPTIONS = [
  { value: "", label: "Todas" },
  { value: "A", label: "Abjuração" },
  { value: "C", label: "Conjuração" },
  { value: "D", label: "Adivinhação" },
  { value: "E", label: "Encantamento" },
  { value: "V", label: "Evocação" },
  { value: "I", label: "Ilusão" },
  { value: "N", label: "Necromancia" },
  { value: "T", label: "Transmutação" },
]

const LEVEL_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "0", label: "Truques (0)" },
  { value: "1", label: "1º Nível" },
  { value: "2", label: "2º Nível" },
  { value: "3", label: "3º Nível" },
  { value: "4", label: "4º Nível" },
  { value: "5", label: "5º Nível" },
  { value: "6", label: "6º Nível" },
  { value: "7", label: "7º Nível" },
  { value: "8", label: "8º Nível" },
  { value: "9", label: "9º Nível" },
]

const CLASS_OPTIONS = [
  { value: "", label: "Todas" },
  { value: "artificer", label: "Artífice" },
  { value: "bard", label: "Bardo" },
  { value: "cleric", label: "Clérigo" },
  { value: "druid", label: "Druida" },
  { value: "paladin", label: "Paladino" },
  { value: "ranger", label: "Patrulheiro" },
  { value: "sorcerer", label: "Feiticeiro" },
  { value: "warlock", label: "Bruxo" },
  { value: "wizard", label: "Mago" },
]

const SORT_OPTIONS = [
  { value: "name", label: "Nome (A-Z)" },
  { value: "-name", label: "Nome (Z-A)" },
  { value: "level", label: "Nível (Menor)" },
  { value: "-level", label: "Nível (Maior)" },
  { value: "school", label: "Escola" },
  { value: "time", label: "Tempo de Conjuração" },
  { value: "range", label: "Alcance" },
  { value: "source", label: "Fonte" },
]

function getSchoolFull(school: string): string {
  return Parser.spSchoolAndSubschoolsAbvsToFull(school)
}

function getSchoolIcon(school: string): React.ReactNode {
  const icons: Record<string, React.ReactNode> = {
    A: <Shield className="size-3" />,
    C: <Sparkles className="size-3" />,
    D: <Eye className="size-3" />,
    E: <Brain className="size-3" />,
    V: <Zap className="size-3" />,
    I: <Sparkles className="size-3" />,
    N: <Skull className="size-3" />,
    T: <Target className="size-3" />,
  }
  return icons[school] || <Sparkles className="size-3" />
}



function formatTime(timeArray: Array<{ number: number; unit: string }>): string {
  if (!timeArray || timeArray.length === 0) return ""
  return timeArray
    .map((t) => {
      const n = t.number
      const u = t.unit.toLocaleLowerCase("pt-BR")
      if (n === 1) return u
      return `${n} ${u}`
    })
    .join(", ")
}

function formatRange(range: { type: string; distance?: { type: string; amount: number } }): string {
  if (!range) return ""
  const { type, distance } = range
  if (type === "Special") return "Especial"
  if (type === "Touch") return "Toque"
  if (type === "Self") return "Si mesmo"
  if (type === "Sight") return "Vista"
  if (type === "Unarmed") return "Sem arma"
  if (type === "Ranged" && distance) return `${distance.amount} ${distance.type}`
  if (type === "Melee" && distance) return `${distance.amount} ${distance.type}`
  return type
}

function formatComponents(components: { v?: boolean; s?: boolean; m?: string }): string {
  const parts: string[] = []
  if (components.v) parts.push("V")
  if (components.s) parts.push("S")
  if (components.m) parts.push(`M (${components.m})`)
  return parts.join(", ")
}

function formatDuration(duration: Array<{ type: string; amount?: number; condition?: string; concentration?: boolean }>): string {
  if (!duration || duration.length === 0) return ""
  return duration.map(d => {
    if (d.type === "instant") return "Instantânea"
    if (d.type === "permanent") return "Permanente"
    if (d.type === "timed" && d.amount) {
      const conc = d.concentration ? " (Concentração)" : ""
      return `${d.amount} ${d.condition || "rodada"}${conc}`
    }
    if (d.type === "special") return "Especial"
    return d.type
  }).join(", ")
}

export function SpellsPage() {
  const { dataset = "spells" } = useParams<{ dataset: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [viewType, setViewType] = useState<"list" | "cards">("cards")
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState("")

  // Filtros avançados
  const [levelFilter, setLevelFilter] = useState("")
  const [schoolFilter, setSchoolFilter] = useState("")
  const [classFilter, setClassFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("")
  const [sortBy, setSortBy] = useState("name")
  const [ritualFilter, setRitualFilter] = useState(false)
  const [concentrationFilter, setConcentrationFilter] = useState(false)

  const validDataset = isDataSetName(dataset) ? dataset : undefined
  const { items, loading, error } = useDataSet<SpellRow>(validDataset)

  // Sincronizar estado com URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams)
    setSearch(params.get("q") || "")
    setLevelFilter(params.get("level") || "")
    setSchoolFilter(params.get("school") || "")
    setClassFilter(params.get("class") || "")
    setSourceFilter(params.get("source") || "")
    setSortBy(params.get("sort") || "name")
    setRitualFilter(params.get("ritual") === "true")
    setConcentrationFilter(params.get("concentration") === "true")
    setPage(parseInt(params.get("page") || "1", 10))
    setViewType((params.get("view") || "cards") as "list" | "cards")
  }, [searchParams])

  const updateUrl = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set("q", search)
    if (levelFilter) params.set("level", levelFilter)
    if (schoolFilter) params.set("school", schoolFilter)
    if (classFilter) params.set("class", classFilter)
    if (sourceFilter) params.set("source", sourceFilter)
    if (sortBy !== "name") params.set("sort", sortBy)
    if (ritualFilter) params.set("ritual", "true")
    if (concentrationFilter) params.set("concentration", "true")
    if (page > 1) params.set("page", String(page))
    if (viewType !== "cards") params.set("view", viewType)
    setSearchParams(params, { replace: true })
  }, [search, levelFilter, schoolFilter, classFilter, sourceFilter, sortBy, ritualFilter, concentrationFilter, page, viewType, setSearchParams])

  useEffect(() => {
    updateUrl()
  }, [updateUrl])

  const resetPage = useCallback(() => setPage(1), [])

  const clearFilters = () => {
    setSearch("")
    setLevelFilter("")
    setSchoolFilter("")
    setClassFilter("")
    setSourceFilter("")
    setRitualFilter(false)
    setConcentrationFilter(false)
    setPage(1)
  }

  const hasActiveFilters = search || levelFilter || schoolFilter || classFilter || sourceFilter || ritualFilter || concentrationFilter

  // Extrair fontes únicas
  const availableSources = useMemo(() => {
    if (!items) return []
    const sources = new Set(items.map(s => s.source).filter(Boolean))
    return Array.from(sources).sort().map(s => ({ value: s, label: s }))
  }, [items])

  const filteredSpells = useMemo(() => {
    if (!items) return []
    let result = items

    // Busca textual
    if (search.trim()) {
      const q = search.toLocaleLowerCase("pt-BR").trim()
      result = result.filter((s) => {
        const preview = stripMarkup(s.entries?.[0] || "")
        return [
          s.name.toLocaleLowerCase("pt-BR"),
          s.source.toLocaleLowerCase("pt-BR"),
          preview.toLocaleLowerCase("pt-BR"),
        ].some((v) => v.includes(q))
      })
    }

    // Filtro Nível
    if (levelFilter !== "") {
      result = result.filter(s => s.level === Number(levelFilter))
    }

    // Filtro Escola
    if (schoolFilter) {
      result = result.filter(s => s.school === schoolFilter)
    }

    // Filtro Classe
    if (classFilter) {
      result = result.filter(s => s.classes?.includes(classFilter))
    }

    // Filtro Fonte
    if (sourceFilter) {
      result = result.filter(s => s.source === sourceFilter)
    }

    // Filtro Ritual
    if (ritualFilter) {
      result = result.filter(s => s.miscTags?.includes("ritual"))
    }

    // Filtro Concentração
    if (concentrationFilter) {
      result = result.filter(s => s.duration?.some(d => d.concentration))
    }

    // Ordenação
    result = [...result].sort((a, b) => {
      const desc = sortBy.startsWith("-")
      const field = desc ? sortBy.slice(1) : sortBy
      let aVal: any, bVal: any

      switch (field) {
        case "level":
          aVal = a.level
          bVal = b.level
          break
        case "school":
          aVal = getSchoolFull(a.school)
          bVal = getSchoolFull(b.school)
          break
        case "time":
          aVal = formatTime(a.time)
          bVal = formatTime(b.time)
          break
        case "range":
          aVal = formatRange(a.range)
          bVal = formatRange(b.range)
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
  }, [items, search, levelFilter, schoolFilter, classFilter, sourceFilter, sortBy, ritualFilter, concentrationFilter])

  const totalPages = Math.max(1, Math.ceil(filteredSpells.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filteredSpells.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (loading) {
    return (
      <div className="page-container flex h-96 flex-col items-center justify-center text-muted">
        <Loader2 className="mb-2 size-8 animate-spin text-accent" />
        Carregando magias…
      </div>
    )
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
                    search && 1, levelFilter && 1, schoolFilter && 1, classFilter && 1,
                    sourceFilter && 1, ritualFilter && 1, concentrationFilter && 1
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

            {/* Nível */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Nível</label>
              <Select
                value={levelFilter}
                onChange={(v) => { setLevelFilter(v); resetPage() }}
                options={LEVEL_OPTIONS}
              />
            </div>

            {/* Escola */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Escola</label>
              <Select
                value={schoolFilter}
                onChange={(v) => { setSchoolFilter(v); resetPage() }}
                options={SCHOOL_OPTIONS}
              />
            </div>

            {/* Classe */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Classe</label>
              <Select
                value={classFilter}
                onChange={(v) => { setClassFilter(v); resetPage() }}
                options={CLASS_OPTIONS}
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

            {/* Ritual */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Ritual</label>
              <Select
                value={ritualFilter ? "true" : ""}
                onChange={(v) => { setRitualFilter(v === "true"); resetPage() }}
                options={[
                  { value: "", label: "Todas" },
                  { value: "true", label: "Apenas Ritual" },
                ]}
              />
            </div>

            {/* Concentração */}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Concentração</label>
              <Select
                value={concentrationFilter ? "true" : ""}
                onChange={(v) => { setConcentrationFilter(v === "true"); resetPage() }}
                options={[
                  { value: "", label: "Todas" },
                  { value: "true", label: "Apenas Concentração" },
                ]}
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
              {filteredSpells.length.toLocaleString("pt-BR")} magia{filteredSpells.length !== 1 ? "s" : ""} encontrada{filteredSpells.length !== 1 ? "s" : ""}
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
        <DataListCards<SpellRow>
          items={currentItems}
          onItemClick={(item) => navigate(`/${dataset}/${encodeURIComponent(String(item.name))}`)}
          renderCardHeader={(item) => (
            <>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5 text-accent">{getSchoolIcon(item.school)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-fg truncate">{item.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge variant="ghost" className="text-xs">
                      {getSchoolFull(item.school)} · {item.level === 0 ? "Truque" : `Nível ${item.level}`}
                    </Badge>
                    {item.miscTags?.includes("ritual") && (
                      <Badge variant="ghost" className="text-xs text-yellow-400">Ritual</Badge>
                    )}
                    {item.duration?.some(d => d.concentration) && (
                      <Badge variant="ghost" className="text-xs text-accent">Concentração</Badge>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
          renderCardBody={(item) => (
            <>
              <p className="mt-1 text-xs text-muted">
                {formatSource(String(item.source || ""))}{item.page != null ? ` · p. ${item.page}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
                <span>⏱️ {formatTime(item.time)}</span>
                <span>📏 {formatRange(item.range)}</span>
                <span>✨ {formatComponents(item.components)}</span>
                <span>⏳ {formatDuration(item.duration)}</span>
              </div>
              <p className="mt-2 text-sm text-muted line-clamp-3">{truncate(stripMarkup(String(item.entries?.[0] || "")), 150)}</p>
            </>
          )}
        />
      )}

      {/* Resultados - Lista/Tabela */}
      {viewType === "list" && (
        <DataListTable<SpellRow>
          items={currentItems}
          columns={columns as unknown as ListColumn<SpellRow>[]}
          itemKey={(item) => `${String(item.source)}:${String(item.name)}`}
          onItemClick={(item) => navigate(`/${dataset}/${encodeURIComponent(String(item.name))}`)}
          className="mt-4"
        />
      )}

      {/* Estados vazios */}
      {!loading && !error && filteredSpells.length === 0 && (
        <div className="text-center py-16 border border-white/10 rounded-lg bg-white/5">
          <Search className="mx-auto mb-4 size-12 text-muted" />
          <h3 className="text-lg font-medium text-fg mb-2">Nenhuma magia encontrada</h3>
          <p className="text-muted mb-4">Tente ajustar os filtros ou a busca.</p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>
              <X className="mr-2 size-4" /> Limpar filtros
            </Button>
          )}
        </div>
      )}

      {/* Paginação */}
      {filteredSpells.length > PAGE_SIZE && (
        <nav className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-4">
          <p className="text-sm text-muted">
            Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredSpells.length)} de {filteredSpells.length.toLocaleString("pt-BR")}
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
