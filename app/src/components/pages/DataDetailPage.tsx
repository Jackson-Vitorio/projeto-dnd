import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Copy, ExternalLink, Loader2, Share2 } from 'lucide-react'
import type { BaseEntry } from '@/types'
import { useDataSet } from '@/hooks/useDataSet'
import { isDataSetName } from '@/utils/data'
import { formatSource, stripMarkup } from '@/utils/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface DetailEntry extends BaseEntry {
  entries?: string[]
  headerEntries?: string[]
  trait?: NamedEntry[]
  action?: NamedEntry[]
  legendary?: NamedEntry[]
  url?: string
}

interface NamedEntry {
  name: string
  entries?: string[]
}

function renderText(text: string): ReactNode {
  if (!text) return null

  const chunks = text.split(/(\{@(?:damage|hit|save) [^}]+\})/g)
  return chunks.map((chunk, index) => {
    const match = /^\{@(damage|hit|save) ([^}]+)\}$/.exec(chunk)
    if (!match) return <span key={index}>{stripMarkup(chunk)}</span>

    const colors: Record<string, string> = {
      damage: 'border-accent/30 bg-accent/10 text-accent',
      hit: 'border-green-500/30 bg-green-900/30 text-green-300',
      save: 'border-purple-500/30 bg-purple-900/30 text-purple-300',
    }
    return <span key={index} className={`mx-0.5 inline-block rounded border px-1.5 py-0.5 font-mono text-xs ${colors[match[1]]}`}>{match[2]}</span>
  })
}

function renderList(items: { type: string; name?: string; entry?: string; style?: string }[]): ReactNode {
  return (
    <ul className="list-disc list-inside space-y-1 text-muted">
      {items.map((item, index) => (
        <li key={index} className="whitespace-pre-line leading-7">
          {item.name && <span className="font-semibold">{item.name}</span>}
          {item.entry && <span>{renderText(item.entry)}</span>}
        </li>
      ))}
    </ul>
  )
}

function renderEntry(entry: string | { type?: string; name?: string; entry?: string; items?: any[]; style?: string }): ReactNode {
  if (typeof entry === 'string') return renderText(entry)

  if (entry.type === 'list' && entry.items) {
    return renderList(entry.items)
  }

  if (entry.entry) return renderText(entry.entry)

  return null
}

export function DataDetailPage() {
  const { dataset = '', name = '' } = useParams<{ dataset: string; name: string }>()
  const navigate = useNavigate()
  const validDataset = isDataSetName(dataset)
  const decodedName = decodeURIComponent(name)
  const { items, loading, error } = useDataSet<DetailEntry>(validDataset ? dataset : undefined)
  const [actionError, setActionError] = useState<string | null>(null)
  const item = items.find((entry) => entry.name === decodedName)

  const copyName = async () => {
    try {
      if (!navigator.clipboard) throw new Error('Área de transferência indisponível.')
      await navigator.clipboard.writeText(item?.name || '')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível copiar o nome.')
    }
  }

  const shareItem = async () => {
    if (!item) return
    try {
      if (navigator.share) {
        await navigator.share({ title: item.name, text: stripMarkup(item.entries?.[0] || '') })
      } else {
        await copyName()
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setActionError('Não foi possível compartilhar este conteúdo.')
    }
  }

  if (loading) {
    return <div className="page-container flex h-72 flex-col items-center justify-center"><Loader2 className="mb-2 size-8 animate-spin text-accent" /><p className="text-muted">Carregando detalhes…</p></div>
  }

  if (error || !item) {
    return (
      <div className="page-container py-20 text-center">
        <h1 className="text-2xl font-bold">{error || 'Entrada não encontrada'}</h1>
        <p className="mt-2 text-muted">O conteúdo solicitado não está disponível nesta categoria.</p>
        <Button className="mt-6" onClick={() => navigate(-1)}>Voltar</Button>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="mb-4 flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}><ChevronLeft className="mr-2 size-4" />Voltar</Button>
        <Button variant="outline" size="sm" onClick={copyName} title="Copiar nome"><Copy className="size-4" /></Button>
        <Button variant="outline" size="sm" onClick={shareItem} title="Compartilhar"><Share2 className="size-4" /></Button>
      </div>

      {actionError && <div className="mb-4 rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-sm text-red-300">{actionError}</div>}

      <Card className="mb-6">
        <CardHeader className="flex flex-col gap-4 pb-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge variant="ghost" className="mb-2">{formatSource(item.source || '')}</Badge>
            <CardTitle className="text-3xl font-bold">{item.name}</CardTitle>
            {item.page != null && <p className="text-sm text-muted">Página {item.page}</p>}
          </div>
          {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" aria-label="Abrir fonte externa"><ExternalLink className="size-4" /></a>}
        </CardHeader>
        <CardContent className="space-y-4 text-muted">
          {item.headerEntries?.map((entry, index) => <EntryBlock key={`header-${index}`} entry={entry} />)}
          {item.entries?.map((entry, index) => <EntryBlock key={`entry-${index}`} entry={entry} />)}
        </CardContent>
      </Card>

      <NamedEntries title="Traços" entries={item.trait} />
      <NamedEntries title="Ações" entries={item.action} />
      <NamedEntries title="Ações Lendárias" entries={item.legendary} />
    </div>
  )
}

function EntryBlock({ entry }: { entry: string | { type?: string; name?: string; entry?: string; items?: any[]; style?: string } }) {
  return <p className="whitespace-pre-line leading-7">{renderEntry(entry)}</p>
}

function NamedEntries({ title, entries }: { title: string; entries?: NamedEntry[] }) {
  if (!entries?.length) return null

  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-lg">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {entries.map((entry, index) => (
          <section key={`${entry.name}-${index}`} className="rounded-lg border border-white/5 bg-white/5 p-4">
            <h2 className="mb-1 font-semibold">{entry.name}</h2>
            {entry.entries?.map((text, textIndex) => <EntryBlock key={textIndex} entry={text} />)}
          </section>
        ))}
      </CardContent>
    </Card>
  )
}
