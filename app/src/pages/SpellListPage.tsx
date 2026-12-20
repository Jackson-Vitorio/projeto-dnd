import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDataSet } from '@/hooks/useDataSet'
import { DataListTable } from '@/components/data/list-renderer'
import { EmptyState } from '@/components/ui/empty-state'
import { Loading } from '@/components/ui/loading'
import { SectionHeader } from '@/components/ui/section'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { applyFilters, paginate } from '@/utils/data'
import type { Spell } from '@/types'

export function SpellListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedSchool, setSelectedSchool] = useState<string>('')

  const { items, loading, error } = useDataSet<Spell>('spells')

  const schools = useMemo(() => {
    const set = new Set<string>()
    for (const item of items) set.add(item.school)
    return Array.from(set).sort()
  }, [items])

  const filtered = useMemo(() => {
    return applyFilters(items, { search, source: selectedSchool ? [selectedSchool] : [] }).filter((item) => {
      if (search) {
        const q = search.toLocaleLowerCase('pt-BR')
        const haystack = `${item.name} ${item.school} ${item.level}`.toLocaleLowerCase('pt-BR')
        if (!haystack.includes(q)) return false
      }
      if (selectedSchool && item.school !== selectedSchool) return false
      return true
    })
  }, [items, search, selectedSchool])

  const { items: paginatedItems, total, totalPages } = useMemo(
    () => paginate(filtered, page, pageSize),
    [filtered, page, pageSize]
  )

  const defaultColumns: readonly { key: string; label: string; render: (item: Spell) => React.ReactNode }[] = [
    { key: 'name', label: 'Magia', render: (item) => <span className="font-medium">{item.name}</span> },
    { key: 'level', label: 'Nível', render: (item) => <span className="text-center font-medium">{item.level === 0 ? 'Truque' : `${item.level}º`}</span> },
    { key: 'school', label: 'Escola', render: (item) => <Badge variant="ghost" className="text-xs">{item.school}</Badge> },
    { key: 'source', label: 'Fonte', render: (item) => <Badge variant="ghost" className="text-xs">{item.source || '—'}</Badge> },
  ]

  if (loading) return <Loading message="Carregando magias…" />

  if (error) {
    return (
      <div className="p-4 max-w-md mx-auto text-center">
        <h2 className="text-lg font-bold text-fg mb-2">Erro ao carregar</h2>
        <p className="text-muted">{error}</p>
      </div>
    )
  }

  if (paginatedItems.length === 0) {
    return (
      <div className="p-4">
        <SectionHeader title="Magias" subtitle="Lista completa de magias" />
        <EmptyState
          title="Nenhuma magia encontrada"
          subtitle={search ? `Tente ajustar sua busca por "${search}".` : 'Não há magias disponíveis.'}
          action={{ label: 'Limpar filtros', onClick: () => { setSearch(''); setSelectedSchool('') } }}
        />
      </div>
    )
  }

  return (
    <div className="p-4">
      <SectionHeader title="Magias" subtitle={`${total} magias encontradas`} />
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex gap-2">
            <Input
              label="Buscar"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Buscar magias…"
              className="max-w-sm"
            />
            <select
              value={selectedSchool}
              onChange={(e) => { setSelectedSchool(e.target.value); setPage(1) }}
              className="input-bordered text-sm"
            >
              <option value="">Todas as escolas</option>
              {schools.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <select
            className="input-bordered text-sm"
            value={String(pageSize)}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
          >
            {[10, 20, 50, 100].map((s) => (
              <option key={s} value={String(s)}>{s} por página</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-white/10">
          <DataListTable
            items={paginatedItems}
            columns={defaultColumns}
            itemKey={(item: Spell) => `${item.source}:${item.name}`}
            onItemClick={(item: Spell) => navigate(`/spells/${encodeURIComponent(item.name)}`)}
          />
        </div>

        <div className="flex items-center justify-between gap-4 mt-4">
          <p className="text-sm text-muted">
            Exibindo {paginatedItems.length} de {total} magias
          </p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="btn btn-outline px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="btn btn-outline px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Próxima
            </button>
            <span className="text-xs text-muted">Página {page} de {totalPages}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
