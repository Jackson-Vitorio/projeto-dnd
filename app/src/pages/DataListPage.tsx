import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDataSet } from '@/hooks/useDataSet'
import { DataListTable } from '@/components/data/list-renderer'
import { EmptyState } from '@/components/ui/empty-state'
import { Loading } from '@/components/ui/loading'
import { SectionHeader } from '@/components/ui/section'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { applyFilters, paginate } from '@/utils/data'
import { stripMarkup } from '@/utils/format'
import type { DataSetName, DataSetMeta } from '@/utils/data'
import type { BaseEntry } from '@/types'

interface DataListPageProps {
  dataset: DataSetName
  meta: DataSetMeta
  view?: 'table' | 'cards'
  columns?: readonly { key: string; label: string; render?: (item: BaseEntry) => React.ReactNode }[]
}

export function DataListPage({ dataset, meta, view = 'cards', columns }: DataListPageProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedView, setSelectedView] = useState<typeof view>(view)

  const { items, loading, error } = useDataSet(dataset)

  const filtered = useMemo(() => applyFilters(items, { search }), [items, search])
  const { items: paginatedItems, total, totalPages } = useMemo(
    () => paginate(filtered, page, pageSize),
    [filtered, page, pageSize]
  )

  const handleSelectView = (v: typeof view) => {
    setSelectedView(v)
    setPage(1)
  }

  const defaultColumns = columns ?? [
    { key: 'name', label: 'Nome', render: (item) => <span className="font-medium">{item.name}</span> },
    { key: 'source', label: 'Fonte', render: (item) => <Badge variant="ghost" className="text-xs">{item.source || '—'}</Badge> },
  ]

  if (loading) return <Loading message={`Carregando ${meta.label.toLowerCase()}…`} />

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
        <SectionHeader title={meta.label} subtitle={`Nenhum ${meta.singularLabel.toLowerCase()} encontrado`} />
        <EmptyState
          title="Nenhum resultado encontrado"
          subtitle={search ? `Tente ajustar sua busca por "${search}".` : `Não há ${meta.label.toLowerCase()} disponíveis.`}
          action={{ label: 'Limpar busca', onClick: () => setSearch('') }}
        />
      </div>
    )
  }

  return (
    <div className="p-4">
      <SectionHeader title={meta.label} subtitle={`${total} ${meta.label.toLowerCase()} encontrados`} />
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <Input
            label="Buscar"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder={`Buscar ${meta.label.toLowerCase()}…`}
            className="max-w-md"
          />
          <div className="flex items-center gap-2">
            <ButtonViewGroup view={selectedView} onSelect={handleSelectView} />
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
        </div>

        <div className="overflow-x-auto rounded-lg border border-white/10">
          {selectedView === 'table' ? (
            <DataListTable
              items={paginatedItems}
              columns={defaultColumns}
              itemKey={(item) => `${item.source}:${item.name}`}
              onItemClick={(item) => navigate(`/${dataset}/${encodeURIComponent(item.name)}`)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedItems.map((item) => (
                <button
                  key={`${item.source}:${item.name}`}
                  type="button"
                  onClick={() => navigate(`/${dataset}/${encodeURIComponent(item.name)}`)}
                  className="card p-4 text-left cursor-pointer hover:bg-white/5 transition-colors border border-white/10 rounded-lg"
                >
                  <div className="font-medium text-fg">{item.name}</div>
                  <div className="mt-1 text-xs text-muted">{item.source || '—'}</div>
                  <div className="mt-2 text-xs text-muted/70">{stripMarkup((item as any).entries?.[0] || (item as any).headerEntries?.[0] || '')}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 mt-4">
          <p className="text-sm text-muted">
            Exibindo {paginatedItems.length} de {total} {meta.label.toLowerCase()}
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

function ButtonViewGroup({ view, onSelect }: { view: 'table' | 'cards'; onSelect: (v: 'table' | 'cards') => void }) {
  return (
    <div className="inline-flex rounded-md border border-white/10">
      <button
        onClick={() => onSelect('cards')}
        className={`px-3 py-1.5 text-sm transition-colors ${
          view === 'cards' ? 'bg-accent text-white' : 'text-muted hover:bg-white/5 hover:text-fg'
        }`}
        aria-label="Visualização em cards"
      >
        🃏
      </button>
      <button
        onClick={() => onSelect('table')}
        className={`px-3 py-1.5 text-sm transition-colors ${
          view === 'table' ? 'bg-accent text-white' : 'text-muted hover:bg-white/5 hover:text-fg'
        }`}
        aria-label="Visualização em tabela"
      >
        📋
      </button>
    </div>
  )
}
