import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { loadSingleDataSetItem } from '@/hooks/useDataSet'
import { EntryRenderer } from '@/components/data/EntryRenderer'
import { Loading } from '@/components/ui/loading'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/section'
import { Badge } from '@/components/ui/badge'

import type { Spell } from '@/types'
import { formatLevel, formatTime, formatComponents, formatRange, formatDuration } from '@/utils/format'

export function SpellDetailPage() {
  const { name } = useParams<{ name: string }>()
  const navigate = useNavigate()
  const [spell, setSpell] = useState<Spell | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSpell = useCallback(async () => {
    if (!name) return
    setLoading(true)
    setError(null)
    try {
      const found = await loadSingleDataSetItem<Spell>('spells', decodeURIComponent(name))
      setSpell(found ?? null)
      if (!found) setError(`Magia "${decodeURIComponent(name)}" não encontrada.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar.')
    } finally {
      setLoading(false)
    }
  }, [name])

  useEffect(() => {
    void loadSpell()
  }, [loadSpell])

  if (loading) return <Loading message="Carregando magia…" />
  if (error) {
    return (
      <div className="p-4 max-w-md mx-auto text-center">
        <h2 className="text-lg font-bold text-fg mb-2">Não encontrado</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={() => navigate('/spells')} className="mt-4">
          Voltar para a lista
        </Button>
      </div>
    )
  }
  if (!spell) return null

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-fg">{spell.name}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge variant="ghost" className="text-xs">{formatLevel(spell.level)}</Badge>
            <Badge variant="primary" className="text-xs">{spell.school}</Badge>
            <Badge variant="ghost" className="text-xs">{formatTime(spell.time)}</Badge>
            <Badge variant="ghost" className="text-xs">{formatRange(spell.range)}</Badge>
            <Badge variant="ghost" className="text-xs">{formatComponents(spell.components)}</Badge>
          </div>
          <div className="mt-2 text-sm text-muted">
            {spell.duration.length > 0 && <span>Duração: {formatDuration(spell.duration)}</span>}
          </div>
        </div>
        <Button onClick={() => navigate('/spells')} className="mt-auto md:mt-0">
          Voltar para a lista
        </Button>
      </div>

      {spell.entries && <EntryRenderer entries={spell.entries} />}
      {spell.higherLevel && spell.higherLevel.length > 0 && (
        <div className="border-t border-white/10 pt-4">
          <SectionHeader title="Em Níveis Superiores" subtitle="Efeitos ao conjurar em nível mais alto" />
          <EntryRenderer entries={spell.higherLevel} />
        </div>
      )}
    </div>
  )
}
