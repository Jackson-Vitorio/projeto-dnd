import { useEffect, useState, type ComponentType } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Loader2, Search, ShieldAlert, Users, Wand2 } from 'lucide-react'
import type { SearchResult } from '@/types'
import { useSearch } from '@/hooks/useSearchIndex'
import { formatSource, truncate } from '@/utils/format'

const TYPE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Magia: Wand2,
  Monstro: ShieldAlert,
  Item: ShieldAlert,
  Espécie: Users,
  Talento: ShieldAlert,
  Antecedente: BookOpen,
  Classe: BookOpen,
  Condição: ShieldAlert,
  Divindade: BookOpen,
}

export function SearchPage() {
  const [params] = useSearchParams()
  const urlQuery = params.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)

  // A busca da barra superior navega para /search?q=…; mantém o campo em sincronia com a URL.
  useEffect(() => { setQuery(urlQuery) }, [urlQuery])
  const { results, loading, ready, error } = useSearch(query, 100)

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    if (value) {
      const params = new URLSearchParams(window.location.search)
      params.set('q', value)
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
    }
  }

  return (
    <div className="page-container space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Busca</h1>
        <p className="text-muted">Pesquise em todo o conteúdo disponível.</p>
      </header>

      <form onSubmit={submitSearch} className="card flex gap-3 p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            className="input pl-9"
            type="search"
            placeholder="O que você está procurando?"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </div>
        <button className="btn btn-primary" type="submit"><Search className="size-4" /><span className="hidden sm:inline">Buscar</span></button>
      </form>

      {loading && <LoadingState />}
      {error && <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">{error}</div>}

      {ready && query && !results.length && <p className="py-12 text-center text-muted">Nenhum resultado para “{query}”.</p>}

      {ready && query && results.length > 0 && <SearchResults results={results} />}

      {ready && !query && <SuggestedCategories />}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex h-48 flex-col items-center justify-center text-muted">
      <Loader2 className="mb-2 size-8 animate-spin text-accent" />
      <p>Indexando conteúdo para busca…</p>
    </div>
  )
}

function SearchResults({ results }: { results: SearchResult[] }) {
  return (
    <section className="overflow-hidden rounded-lg border border-white/10">
      <div className="border-b border-white/10 px-4 py-3 text-sm font-medium text-muted">{results.length} resultado{results.length === 1 ? '' : 's'}</div>
      <div className="divide-y divide-white/5">
        {results.map((result) => {
          const Icon = TYPE_ICONS[result.type] || BookOpen
          return (
            <Link key={result.id} to={result.url || '/'} className="flex gap-3 p-4 no-underline transition-colors hover:bg-white/5">
              <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded bg-white/5 ${getTypeColor(result.type)}`}><Icon className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-fg">{result.name}</span>
                <span className="block text-xs text-muted">{formatSource(result.source)}{result.page != null ? ` · p. ${result.page}` : ''} · {result.type}</span>
                {result.preview && <span className="mt-1 block line-clamp-2 text-sm text-muted">{truncate(result.preview, 180)}</span>}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function SuggestedCategories() {
  const links = [
    { to: '/spells', label: 'Magias', detail: 'Feitiçário completo', Icon: Wand2, color: 'text-blue-400' },
    { to: '/bestiary', label: 'Bestiário', detail: 'Monstros e criaturas', Icon: ShieldAlert, color: 'text-red-400' },
    { to: '/items', label: 'Itens', detail: 'Equipamentos e mágicos', Icon: ShieldAlert, color: 'text-yellow-400' },
  ]

  return (
    <section className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-3">
      {links.map(({ to, label, detail, Icon, color }) => (
        <Link key={to} to={to} className="card flex items-center gap-3 p-4 no-underline hover:bg-white/5">
          <Icon className={`size-6 ${color}`} />
          <span><span className="block font-medium text-fg">{label}</span><span className="text-xs text-muted">{detail}</span></span>
        </Link>
      ))}
    </section>
  )
}

function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    Magia: 'text-blue-400', Monstro: 'text-red-400', Item: 'text-yellow-400', Espécie: 'text-green-400',
    Talento: 'text-orange-400', Antecedente: 'text-rose-400', Classe: 'text-purple-400',
    Condição: 'text-slate-400', Divindade: 'text-amber-400',
  }
  return colors[type] || 'text-muted'
}
