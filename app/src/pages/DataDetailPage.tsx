import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { loadSingleDataSetItem } from '@/hooks/useDataSet'
import { EntryRenderer } from '@/components/data/EntryRenderer'
import { Loading } from '@/components/ui/loading'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/section'
import type { DataSetName, DataSetMeta } from '@/utils/data'
import type { BaseEntry } from '@/types'
import type { EntryNode } from '@/utils/entries'

interface DataDetailPageProps {
  dataset: DataSetName
  meta: DataSetMeta
}

export function DataDetailPage({ dataset, meta }: DataDetailPageProps) {
  const { name } = useParams<{ name: string }>()
  const navigate = useNavigate()
  const [item, setItem] = useState<BaseEntry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadItem = useCallback(async () => {
    if (!name) return
    setLoading(true)
    setError(null)
    try {
      const found = await loadSingleDataSetItem<BaseEntry>(dataset, decodeURIComponent(name))
      setItem(found ?? null)
      if (!found) setError(`${meta.singularLabel} "${decodeURIComponent(name)}" não encontrado.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar.')
    } finally {
      setLoading(false)
    }
  }, [dataset, name, meta.singularLabel])

  useEffect(() => {
    void loadItem()
  }, [loadItem])

  if (loading) return <Loading message={`Carregando ${meta.singularLabel.toLowerCase()}…`} />
  if (error) {
    return (
      <div className="p-4 max-w-md mx-auto text-center">
        <h2 className="text-lg font-bold text-fg mb-2">Não encontrado</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={() => navigate(`/${dataset}`)} className="mt-4">
          Voltar para a lista
        </Button>
      </div>
    )
  }
  if (!item) return null

  const entries = (item as BaseEntry & { entries?: EntryNode }).entries
  const headerEntries = (item as BaseEntry & { headerEntries?: EntryNode }).headerEntries

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      <SectionHeader title={item.name || 'Sem nome'} subtitle={item.source ? `Fonte: ${item.source}` : undefined} />
      {item.page && (
        <p className="text-xs text-muted">Página: {item.page}</p>
      )}
      {entries && <EntryRenderer entries={entries} />}
      {headerEntries && (
        <div className="border-t border-white/10 pt-4">
          <SectionHeader title="Cabeçalho" subtitle="Informações resumidas" />
          <EntryRenderer entries={headerEntries} />
        </div>
      )}
    </div>
  )
}
