import type { DataSetName } from '@/utils/data'

export const MAIN_NAVIGATION: Array<{ label: string; path: string; description: string }> = [
  { label: 'Início', path: '/', description: 'Página inicial' },
  { label: 'Magias', path: '/spells', description: 'Feitiçário completo' },
  { label: 'Bestiário', path: '/bestiary', description: 'Monstros e criaturas' },
  { label: 'Itens', path: '/items', description: 'Equipamentos e itens mágicos' },
  { label: 'Classes', path: '/classes', description: 'Classes e subclasses' },
  { label: 'Espécies', path: '/races', description: 'Espécies jogáveis' },
]

export const DATASET_GROUPS: Array<{ title: string; items: DataSetName[] }> = [
  {
    title: 'Jogador',
    items: ['classes', 'races', 'backgrounds', 'feats', 'optionalfeatures', 'items', 'spells', 'languages', 'names'],
  },
  {
    title: 'Mestre',
    items: ['bestiary', 'encounters', 'trapshazards', 'objects', 'vehicles', 'deities', 'cultsboons', 'bastions'],
  },
  {
    title: 'Regras e referências',
    items: ['actions', 'conditionsdiseases', 'variantrules', 'tables', 'skills', 'senses', 'psionics', 'rewards'],
  },
  {
    title: 'Conteúdo adicional',
    items: ['recipes', 'decks', 'magicvariants'],
  },
]
