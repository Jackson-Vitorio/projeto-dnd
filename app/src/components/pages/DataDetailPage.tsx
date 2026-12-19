import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Copy, ExternalLink, Loader2, Share2 } from 'lucide-react'
import type { BaseEntry } from '@/types'
import { useDataSet } from '@/hooks/useDataSet'
import { isDataSetName } from '@/utils/data'
import { formatSource } from '@/utils/format'
import { formatAlignmentValue, formatCRValue, formatMonsterType, formatSizeValue } from '@/utils/monster'
import { toPlainText, type EntryNode } from '@/utils/entries'
import { EntryRenderer } from '@/components/data/EntryRenderer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/** Os campos de texto do 5etools podem ser strings OU objetos aninhados (EntryNode). */
export interface DetailEntry extends BaseEntry {
  entries?: EntryNode
  headerEntries?: EntryNode
  type?: unknown
  size?: unknown
  alignment?: unknown
  cr?: unknown
  url?: string
  [key: string]: unknown
}

const SECTIONS: Array<[key: string, title: string]> = [
  ['entriesHigherLevel', 'Em níveis superiores'],
  ['trait', 'Traços'],
  ['action', 'Ações'],
  ['bonus', 'Ações Bônus'],
  ['reaction', 'Reações'],
  ['legendary', 'Ações Lendárias'],
  ['mythic', 'Ações Míticas'],
  ['variant', 'Variantes'],
]

function hasContent(value: unknown): boolean {
  if (value == null) return false
  if (Array.isArray(value)) return value.length > 0
  return typeof value === 'string' ? value.trim().length > 0 : true
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** Texto curto usado ao compartilhar. */
export function shareText(item: DetailEntry): string {
  const source = hasContent(item.entries) ? item.entries : hasContent(item.headerEntries) ? item.headerEntries : item.trait
  return toPlainText(source as EntryNode).slice(0, 400)
}

/** Parte visual pura (sem fetch): recebe o item e renderiza. */
export function DataDetailView({ item, dataset }: { item: DetailEntry; dataset?: string }) {
  const isMonster = dataset === 'bestiary' || item.cr !== undefined || item.hp !== undefined
  const meta = isMonster
    ? [formatSizeValue(item.size), formatMonsterType(item.type), formatAlignmentValue(item.alignment), item.cr !== undefined ? `CR ${formatCRValue(item.cr)}` : '']
        .filter((part) => part && part !== '—')
        .join(' · ')
    : ''

  const hasBody = hasContent(item.headerEntries) || hasContent(item.entries)
  const sections = SECTIONS.filter(([key]) => hasContent(item[key]))

  return (
    <>
      <Card className="mb-6">
        <CardHeader className="flex flex-col gap-4 pb-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge variant="ghost" className="mb-2">{formatSource(item.source || '')}</Badge>
            <CardTitle className="text-3xl font-bold">{item.name}</CardTitle>
            {meta && <p className="mt-1 text-sm text-muted">{meta}</p>}
            {item.page != null && <p className="text-sm text-muted">Página {item.page}</p>}
          </div>
          {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" aria-label="Abrir fonte externa"><ExternalLink className="size-4" /></a>}
        </CardHeader>
        <CardContent className="space-y-4 text-muted">
          {hasContent(item.headerEntries) && <EntryRenderer entries={item.headerEntries} />}
          {hasContent(item.entries) && <EntryRenderer entries={item.entries} />}
          {!hasBody && sections.length === 0 && <p>Sem descrição disponível para esta entrada.</p>}
        </CardContent>
      </Card>

      {sections.map(([key, title]) => (
        <Card key={key} className="mb-6">
          <CardHeader><CardTitle className="text-lg">{title}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-muted">
            <EntryRenderer entries={item[key] as EntryNode} className="space-y-4" />
          </CardContent>
        </Card>
      ))}
    </>
  )
}

export function DataDetailPage() {
  const { dataset = '', name = '' } = useParams<{ dataset: string; name: string }>()
  const navigate = useNavigate()
  const validDataset = isDataSetName(dataset)
  const decodedName = safeDecode(name)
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
        await navigator.share({ title: item.name, text: shareText(item) })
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

      <DataDetailView item={item} dataset={dataset} />
    </div>
  )
}
