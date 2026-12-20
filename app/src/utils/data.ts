import type { BaseEntry, FiltersState } from '@/types'

const DATA_BASE = '/data'

type IndexStrategy = 'single' | 'multi-file'

export type DataSetName =
  | 'actions'
  | 'backgrounds'
  | 'bastions'
  | 'bestiary'
  | 'classes'
  | 'conditionsdiseases'
  | 'cultsboons'
  | 'decks'
  | 'deities'
  | 'encounters'
  | 'feats'
  | 'items'
  | 'languages'
  | 'magicvariants'
  | 'names'
  | 'objects'
  | 'optionalfeatures'
  | 'psionics'
  | 'races'
  | 'recipes'
  | 'rewards'
  | 'senses'
  | 'skills'
  | 'spells'
  | 'tables'
  | 'trapshazards'
  | 'variantrules'
  | 'vehicles'

export interface DataSetMeta {
  name: DataSetName
  label: string
  singularLabel: string
  file: string
  itemKeys: string[]
  strategy: IndexStrategy
  itemKey?: string
}

export const DATASETS: Record<DataSetName, DataSetMeta> = {
  actions: { name: 'actions', label: 'Ações', singularLabel: 'Ação', file: 'actions.json', itemKeys: ['action'], strategy: 'single' },
  backgrounds: { name: 'backgrounds', label: 'Antecedentes', singularLabel: 'Antecedente', file: 'backgrounds.json', itemKeys: ['background'], strategy: 'single' },
  bastions: { name: 'bastions', label: 'Bastiões', singularLabel: 'Bastião', file: 'bastions.json', itemKeys: ['facility'], strategy: 'single' },
  bestiary: { name: 'bestiary', label: 'Bestiário', singularLabel: 'Monstro', file: 'bestiary/index.json', itemKeys: ['monster'], strategy: 'multi-file' },
  classes: { name: 'classes', label: 'Classes', singularLabel: 'Classe', file: 'class/index.json', itemKeys: ['class'], strategy: 'multi-file' },
  conditionsdiseases: { name: 'conditionsdiseases', label: 'Condições e Doenças', singularLabel: 'Condição', file: 'conditionsdiseases.json', itemKeys: ['condition', 'disease', 'status'], strategy: 'single' },
  cultsboons: { name: 'cultsboons', label: 'Cultos e Bênçãos', singularLabel: 'Culto ou Bênção', file: 'cultsboons.json', itemKeys: ['cult', 'boon'], strategy: 'single' },
  decks: { name: 'decks', label: 'Baralhos', singularLabel: 'Baralho', file: 'decks.json', itemKeys: ['deck'], strategy: 'single' },
  deities: { name: 'deities', label: 'Divindades', singularLabel: 'Divindade', file: 'deities.json', itemKeys: ['deity'], strategy: 'single' },
  encounters: { name: 'encounters', label: 'Encontros', singularLabel: 'Encontro', file: 'encounters.json', itemKeys: ['encounter'], strategy: 'single' },
  feats: { name: 'feats', label: 'Talentos', singularLabel: 'Talento', file: 'feats.json', itemKeys: ['feat'], strategy: 'single' },
  items: { name: 'items', label: 'Itens', singularLabel: 'Item', file: 'items.json', itemKeys: ['item'], strategy: 'single' },
  languages: { name: 'languages', label: 'Idiomas', singularLabel: 'Idioma', file: 'languages.json', itemKeys: ['language'], strategy: 'single' },
  magicvariants: { name: 'magicvariants', label: 'Variantes Mágicas', singularLabel: 'Variante Mágica', file: 'magicvariants.json', itemKeys: ['magicvariant'], strategy: 'single' },
  names: { name: 'names', label: 'Nomes', singularLabel: 'Tabela de Nome', file: 'names.json', itemKeys: ['name'], strategy: 'single' },
  objects: { name: 'objects', label: 'Objetos', singularLabel: 'Objeto', file: 'objects.json', itemKeys: ['object'], strategy: 'single' },
  optionalfeatures: { name: 'optionalfeatures', label: 'Opções e Recursos', singularLabel: 'Opção ou Recurso', file: 'optionalfeatures.json', itemKeys: ['optionalfeature'], strategy: 'single' },
  psionics: { name: 'psionics', label: 'Psiónicos', singularLabel: 'Poder Psiônico', file: 'psionics.json', itemKeys: ['psionic'], strategy: 'single' },
  races: { name: 'races', label: 'Espécies', singularLabel: 'Espécie', file: 'races.json', itemKeys: ['race', 'subrace'], strategy: 'single' },
  recipes: { name: 'recipes', label: 'Receitas', singularLabel: 'Receita', file: 'recipes.json', itemKeys: ['recipe'], strategy: 'single' },
  rewards: { name: 'rewards', label: 'Dons e Recompensas', singularLabel: 'Recompensa', file: 'rewards.json', itemKeys: ['reward'], strategy: 'single' },
  senses: { name: 'senses', label: 'Sentidos', singularLabel: 'Sentido', file: 'senses.json', itemKeys: ['sense'], strategy: 'single' },
  skills: { name: 'skills', label: 'Perícias', singularLabel: 'Perícia', file: 'skills.json', itemKeys: ['skill'], strategy: 'single' },
  spells: { name: 'spells', label: 'Magias', singularLabel: 'Magia', file: 'spells/index.json', itemKeys: ['spell'], strategy: 'multi-file' },
  tables: { name: 'tables', label: 'Tabelas', singularLabel: 'Tabela', file: 'tables.json', itemKeys: ['table', 'tableGroup'], strategy: 'single' },
  trapshazards: { name: 'trapshazards', label: 'Armadilhas e Perigos', singularLabel: 'Armadilha ou Perigo', file: 'trapshazards.json', itemKeys: ['trap', 'hazard'], strategy: 'single' },
  variantrules: { name: 'variantrules', label: 'Regras Variantes', singularLabel: 'Regra Variante', file: 'variantrules.json', itemKeys: ['variantrule'], strategy: 'single' },
  vehicles: { name: 'vehicles', label: 'Veículos', singularLabel: 'Veículo', file: 'vehicles.json', itemKeys: ['vehicle', 'vehicleUpgrade'], strategy: 'single' },
}

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

export async function fetchJson<T = unknown>(path: string, options?: { ttl?: number }): Promise<T> {
  const ttl = options?.ttl ?? CACHE_TTL
  const now = Date.now()
  const cached = cache.get(path)
  if (cached && now - cached.timestamp < cached.ttl) return cached.data as T

  const response = await fetch(`${DATA_BASE}/${path.replace(/^\//, '')}`, { cache: 'force-cache' })
  if (!response.ok) throw new Error(`Falha ao carregar ${path}: ${response.status} ${response.statusText}`)

  const data = (await response.json()) as T
  cache.set(path, { data, timestamp: now, ttl })
  return data
}

/** Garante name/source como string (algumas sub-raças do 5etools não têm "name"). */
function normalizeItem<T extends BaseEntry>(item: T): T {
  const raw = item as unknown as Record<string, unknown>
  if (!raw || typeof raw !== 'object') return item
  const hasName = typeof raw.name === 'string' && raw.name.length > 0
  const hasSource = typeof raw.source === 'string'
  if (hasName && hasSource) return item

  const fallbackName = typeof raw.raceName === 'string' ? `${raw.raceName} (padrão)` : typeof raw.shortName === 'string' ? raw.shortName : '(sem nome)'
  const fallbackSource = typeof raw.raceSource === 'string' ? raw.raceSource : ''
  return { ...item, name: hasName ? raw.name : fallbackName, source: hasSource ? raw.source : fallbackSource } as T
}

function getItems<T extends BaseEntry>(data: Record<string, unknown>, itemKeys: string[]): T[] {
  return itemKeys.flatMap((itemKey) => {
    const value = data[itemKey]
    return Array.isArray(value) ? (value as T[]).map(normalizeItem) : []
  })
}

export async function loadDataSetItems<T extends BaseEntry>(name: DataSetName): Promise<T[]> {
  const meta = DATASETS[name]
  if (!meta) return []

  if (meta.strategy === 'single') {
    const data = await fetchJson<Record<string, unknown>>(meta.file)
    return getItems<T>(data, meta.itemKeys)
  }

  const index = await fetchJson<Record<string, string>>(meta.file)
  const directory = meta.file.slice(0, meta.file.lastIndexOf('/') + 1)
  const dataFiles = [...new Set(Object.values(index))]
  const chunks = await Promise.all(
    dataFiles.map(async (file) => {
      try {
        const data = await fetchJson<Record<string, unknown>>(`${directory}${file}`)
        return getItems<T>(data, meta.itemKeys)
      } catch (error) {
        console.warn(`Falha ao carregar ${directory}${file}`, error)
        return [] as T[]
      }
    })
  )

  return chunks.flat()
}

export async function findDataSetItem<T extends BaseEntry>(name: DataSetName, itemName: string): Promise<T | null> {
  const items = await loadDataSetItems<T>(name)
  return items.find((item) => item.name === itemName) ?? null
}

export function getDataSetMeta(name: string): DataSetMeta | undefined {
  return DATASETS[name as DataSetName]
}

export function isDataSetName(name: string): name is DataSetName {
  return name in DATASETS
}

export function getAllDataSetNames(): DataSetName[] {
  return Object.keys(DATASETS) as DataSetName[]
}

export function clearDataCache() {
  cache.clear()
}

/** Aplica filtros genéricos a uma lista de itens. */
export function applyFilters<T extends BaseEntry>(items: T[], filters: Partial<FiltersState>): T[] {
  return items.filter((item) => {
    if (filters.search) {
      const q = filters.search.toLocaleLowerCase('pt-BR')
      const haystack = `${item.name} ${item.source || ''} ${item.page ?? ''}`.toLocaleLowerCase('pt-BR')
      if (!haystack.includes(q)) return false
    }
    if (filters.source?.length && !filters.source.includes(item.source || '')) return false
    return true
  })
}

/** Paginação simples para listas de itens. */
export function paginate<T>(items: T[], page: number, pageSize: number): { items: T[]; total: number; totalPages: number } {
  const total = items.length
  const totalPages = Math.ceil(total / pageSize)
  const start = (page - 1) * pageSize
  const end = start + pageSize
  return { items: items.slice(start, end), total, totalPages }
}
