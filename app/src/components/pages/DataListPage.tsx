import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, LayoutGrid, List, Search } from 'lucide-react'
import type { BaseEntry } from '@/types'
import { useDataSet } from '@/hooks/useDataSet'
import { getDataSetMeta, isDataSetName } from '@/utils/data'
import { formatCR, formatLevel, formatSource, stripMarkup } from '@/utils/format'
import { useAppStore } from '@/store/useAppStore'

interface ListItem extends BaseEntry {
  entries?: unknown[]
  level?: number
  cr?: unknown
  school?: string
}

const PAGE_SIZE = 25

export function DataListPage() {
  const { dataset = '' } = useParams<{ dataset: string }>()
  const navigate = useNavigate()
  const viewType = useAppStore((state) => state.viewType)
  const setViewType = useAppStore((state) => state.setViewType)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const validDataset = isDataSetName(dataset)
  const meta = getDataSetMeta(dataset)
  const { items, loading, error } = useDataSet<ListItem>(validDataset ? dataset : undefined)

  const filtered = useMemo(() => {
    const query = search.toLocaleLowerCase('pt-BR').trim()
    if (!query) return items

    return items.filter((item) => {
      const preview = stripMarkup(item.entries?.[0])
      return [item.name, item.source, preview].some((value) => typeof value === 'string' && value.toLocaleLowerCase('pt-BR').includes(query))
    })
  }, [items, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  if (!validDataset || !meta) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">Categoria não encontrada</h1>
        <p className="mt-2 text-muted">A rota “/{dataset}” não corresponde a uma categoria de dados.</p>
        <Link to="/" className="btn btn-primary mt-6">Voltar ao início</Link>
      </div>
    )
  }

  return (
    <div className="page-container space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="mb-1 text-sm text-accent">Referências / {meta.label}</p>
          <h1 className="text-3xl font-bold">{meta.label}</h1>
          <p className="text-muted">{loading ? 'Carregando dados…' : `${filtered.length.toLocaleString('pt-BR')} entradas`}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              type="search"
              value={search}
              placeholder={`Filtrar ${meta.label.toLocaleLowerCase('pt-BR')}…`}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewType('list')}
              className={`rounded-md border border-white/10 p-2 ${viewType === 'list' ? 'bg-white/10 text-fg' : 'text-muted hover:bg-white/5'}`}
              aria-label="Visualizar como lista"
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewType('grid')}
              className={`rounded-md border border-white/10 p-2 ${viewType === 'grid' ? 'bg-white/10 text-fg' : 'text-muted hover:bg-white/5'}`}
              aria-label="Visualizar como cards"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {error && <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">{error}</div>}

      {loading && <div className="flex h-72 items-center justify-center text-muted">Carregando {meta.label.toLocaleLowerCase('pt-BR')}…</div>}

      {!loading && !error && viewType === 'list' && (
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-muted">
                <th className="p-3 font-semibold">Nome</th>
                <th className="hidden p-3 font-semibold sm:table-cell">Fonte</th>
                {dataset === 'spells' && <th className="hidden p-3 font-semibold md:table-cell">Nível</th>}
                {dataset === 'bestiary' && <th className="hidden p-3 font-semibold md:table-cell">CR</th>}
                <th className="p-3 text-right font-semibold">Página</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {currentItems.map((item) => <ListRow key={`${item.source}:${item.name}`} dataset={dataset} item={item} onOpen={() => navigate(`/${dataset}/${encodeURIComponent(item.name)}`)} />)}
              {!currentItems.length && <EmptyRow colSpan={dataset === 'spells' || dataset === 'bestiary' ? 4 : 3} />}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && viewType === 'grid' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {currentItems.map((item) => (
            <button
              type="button"
              key={`${item.source}:${item.name}`}
              onClick={() => navigate(`/${dataset}/${encodeURIComponent(item.name)}`)}
              className="card p-4 text-left cursor-pointer hover:bg-white/5"
            >
              <p className="font-medium">{item.name}</p>
              <p className="mt-1 text-xs text-muted">{formatSource(item.source || '')}{item.page != null ? ` · p. ${item.page}` : ''}</p>
              {dataset === 'spells' && <p className="mt-2 text-xs text-accent">{formatLevel(item.level ?? 0)} · {item.school || '—'}</p>}
              {dataset === 'bestiary' && <p className="mt-2 text-xs text-accent">CR {formatCR(item.cr)}</p>}
              {item.entries?.[0] != null && <p className="mt-3 line-clamp-2 text-sm text-muted">{stripMarkup(item.entries[0])}</p>}
            </button>
          ))}
          {!currentItems.length && <p className="col-span-full py-10 text-center text-muted">Nenhum resultado encontrado.</p>}
        </div>
      )}

      {!loading && filtered.length > PAGE_SIZE && (
        <nav className="flex items-center justify-between border-t border-white/10 pt-4" aria-label="Paginação">
          <p className="text-sm text-muted">Exibindo {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} de {filtered.length}</p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-ghost px-3" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm text-muted">{currentPage} / {totalPages}</span>
            <button type="button" className="btn btn-ghost px-3" disabled={currentPage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}

function ListRow({ dataset, item, onOpen }: { dataset: string; item: ListItem; onOpen: () => void }) {
  return (
    <tr className="cursor-pointer transition-colors hover:bg-white/5" onClick={onOpen}>
      <td className="p-3">
        <p className="font-medium">{item.name}</p>
        {item.entries?.[0] != null && <p className="max-w-lg truncate text-xs text-muted">{stripMarkup(item.entries[0])}</p>}
      </td>
      <td className="hidden p-3 text-muted sm:table-cell">{formatSource(item.source || '')}</td>
      {dataset === 'spells' && <td className="hidden p-3 md:table-cell">{formatLevel(item.level ?? 0)}</td>}
      {dataset === 'bestiary' && <td className="hidden p-3 md:table-cell">{formatCR(item.cr)}</td>}
      <td className="p-3 text-right text-muted">{item.page ?? '—'}</td>
    </tr>
  )
}

function EmptyRow({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-8 text-center text-muted">Nenhum resultado encontrado.</td>
    </tr>
  )
}
