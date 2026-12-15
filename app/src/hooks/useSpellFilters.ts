/**
 * Hook para gerenciar filtros de spells baseado no 5etools antigo
 */

import { useCallback, useState } from "react"
import { useSearchParams } from "react-router-dom"

export interface SpellFilterState {
  school: Set<string>
  level: Set<string>
  components: Set<string>
  time: Set<string>
  range: Set<string>
  duration: Set<string>
  source: Set<string>
  search: string
}

export function useSpellFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<SpellFilterState>({
    school: new Set(),
    level: new Set(),
    components: new Set(),
    time: new Set(),
    range: new Set(),
    duration: new Set(),
    source: new Set(),
    search: searchParams.get("q") || "",
  })

  const syncToUrl = useCallback(() => {
    const params = new URLSearchParams()
    if (filters.search) params.set("q", filters.search)
    if (filters.school.size) params.set("school", [...filters.school].join(","))
    if (filters.level.size) params.set("level", [...filters.level].join(","))
    if (filters.components.size) params.set("components", [...filters.components].join(","))
    if (filters.time.size) params.set("time", [...filters.time].join(","))
    if (filters.range.size) params.set("range", [...filters.range].join(","))
    if (filters.duration.size) params.set("duration", [...filters.duration].join(","))
    if (filters.source.size) params.set("source", [...filters.source].join(","))
    setSearchParams(params)
  }, [filters, setSearchParams])

  const toggleFilter = useCallback((key: keyof SpellFilterState, value: string) => {
    setFilters((prev) => {
      const next = new Set(prev[key])
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return { ...prev, [key]: next }
    })
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      school: new Set(),
      level: new Set(),
      components: new Set(),
      time: new Set(),
      range: new Set(),
      duration: new Set(),
      source: new Set(),
      search: "",
    })
    setSearchParams(new URLSearchParams())
  }, [setSearchParams])

  const setSearch = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, search: value }))
  }, [])

  return { filters, toggleFilter, clearFilters, setSearch, syncToUrl }
}
