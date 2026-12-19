import type { BaseEntry, SearchResult } from '@/types'
import { getAllDataSetNames, loadDataSetItems, type DataSetName } from '@/utils/data'
import { stripMarkup } from '@/utils/format'

export interface SearchIndexEntry extends SearchResult {
  searchText: string
}

class SearchIndex {
  private entries: SearchIndexEntry[] = []
  private buildPromise: Promise<void> | null = null
  private built = false

  build(): Promise<void> {
    if (this.built) return Promise.resolve()
    if (this.buildPromise) return this.buildPromise

    this.buildPromise = this.buildIndex()
    return this.buildPromise
  }

  private async buildIndex(): Promise<void> {
    const entries: SearchIndexEntry[] = []

    for (const dataset of getAllDataSetNames()) {
      try {
        const items = await loadDataSetItems<BaseEntry>(dataset)
        entries.push(...items.map((item) => this.createEntry(dataset, item)))
      } catch (error) {
        console.warn(`Falha ao indexar ${dataset}`, error)
      }
    }

    this.entries = entries
    this.built = true
  }

  private createEntry(dataset: DataSetName, item: BaseEntry): SearchIndexEntry {
    const preview = this.extractPreview(item)
    const type = this.getTypeLabel(dataset)

    return {
      id: `${dataset}:${item.source}:${item.name}`,
      dataset,
      type,
      name: item.name,
      source: item.source || '',
      page: item.page,
      preview,
      url: `/${dataset}/${encodeURIComponent(item.name)}`,
      searchText: `${item.name} ${item.source || ''} ${preview}`.toLocaleLowerCase('pt-BR'),
    }
  }

  private extractPreview(item: BaseEntry): string {
    const candidate = item as BaseEntry & Record<string, unknown>
    const fields = ['entries', 'headerEntries', 'description', 'desc', 'text', 'content']

    for (const field of fields) {
      const value = candidate[field]
      if (Array.isArray(value)) {
        for (const part of value) {
          const text = stripMarkup(part)
          if (text) return text.slice(0, 220)
        }
      } else if (value != null) {
        const text = stripMarkup(value)
        if (text) return text.slice(0, 220)
      }
    }

    return ''
  }

  private getTypeLabel(dataset: DataSetName): string {
    const labels: Record<DataSetName, string> = {
      actions: 'Ação', backgrounds: 'Antecedente', bastions: 'Bastião', bestiary: 'Monstro',
      classes: 'Classe', conditionsdiseases: 'Condição', cultsboons: 'Culto ou Bênção',
      decks: 'Baralho', deities: 'Divindade', encounters: 'Encontro', feats: 'Talento',
      items: 'Item', languages: 'Idioma', magicvariants: 'Variante Mágica', names: 'Tabela de Nome',
      objects: 'Objeto', optionalfeatures: 'Opção ou Recurso', psionics: 'Poder Psiônico',
      races: 'Espécie', recipes: 'Receita', rewards: 'Recompensa', senses: 'Sentido',
      skills: 'Perícia', spells: 'Magia', tables: 'Tabela', trapshazards: 'Armadilha ou Perigo',
      variantrules: 'Regra Variante', vehicles: 'Veículo',
    }
    return labels[dataset]
  }

  search(query: string, limit = 50): SearchResult[] {
    if (!this.built) return []

    const normalized = query.toLocaleLowerCase('pt-BR').trim()
    if (!normalized) return []

    return this.entries
      .map((entry) => ({ entry, score: this.getScore(entry, normalized) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name, 'pt-BR'))
      .slice(0, limit)
      .map(({ entry }) => ({
        id: entry.id,
        type: entry.type,
        name: entry.name,
        source: entry.source,
        page: entry.page,
        preview: entry.preview,
        url: entry.url,
      }))
  }

  private getScore(entry: SearchIndexEntry, query: string): number {
    const name = entry.name.toLocaleLowerCase('pt-BR')
    if (name === query) return 100
    if (name.startsWith(query)) return 80
    if (name.includes(query)) return 60
    if (entry.searchText.includes(query)) return 30
    return 0
  }

  get size(): number {
    return this.entries.length
  }
}

export const searchIndex = new SearchIndex()
