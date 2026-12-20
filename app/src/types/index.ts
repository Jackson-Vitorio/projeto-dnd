/**
 * Tipos compartilhados para o sistema de dados do projeto-dnd
 * Baseado nos dados de 5etools-src-translation-main/data/
 */

export interface DataSource {
  id: string
  name: string
  abbreviation: string
  url?: string
}

export interface BaseEntry {
  name: string
  source: string
  page?: number
  srd?: boolean
  basicRules?: boolean
  reprintedAs?: string[]
  otherSources?: Array<{ source: string; page?: number }>
  edition?: string
}

export interface ImageEntry {
  id?: string
  type?: string
  width?: number
  height?: number
  src?: string
  alt?: string
  caption?: string
  credit?: string
  url?: string
}

// ── Spells ──
export interface SpellComponents {
  v?: boolean
  s?: boolean
  m?: boolean
}

export interface SpellRange {
  type: string
  distance?: { type: string; amount: number }
}

export interface SpellDuration {
  type: string
  amount?: number
  condition?: string
  until?: string
  concentration?: boolean
}

export interface Spell extends BaseEntry {
  level: number
  school: string
  time: Array<{ number: number; unit: string }>
  range: SpellRange
  components: SpellComponents
  duration: SpellDuration[]
  entries?: string[]
  headerEntries?: string[]
  higherLevel?: string[]
  scalingLevelDice?: { label: string; scaling: Record<string, string> }
  miscTags?: string[]
  damageTags?: string[]
  save?: string
  abilityCheck?: string
  damageInflict?: string[]
  conditionInflict?: string[]
  attack?: string
  attackType?: string[]
  material?: string
  classes?: string[]
  subclasses?: string[]
  url?: string
}

// ── Monsters ──
export interface MonsterAC {
  ac: number
  from: string[]
}

export interface MonsterHP {
  special?: string
  average?: number
  formula?: string
}

export interface MonsterSpeed {
  walk?: number
  fly?: number
  swim?: number
  climb?: number
  burrow?: number
}

export interface MonsterSense {
  type: string
  distance?: number
}

export interface MonsterTrait {
  name: string
  entries?: string[]
  headerEntries?: string[]
  usage?: { type: string; times?: number; dice?: { number: number; faces: number } }
  spellcasting?: Record<string, unknown>
}

export interface MonsterAction {
  name: string
  entries?: string[]
  headerEntries?: string[]
  usage?: { type: string; times?: number; dice?: { number: number; faces: number } }
  attack?: number[]
  damage?: Array<{ damage: string; damageType: string }>
}

export interface Monster extends BaseEntry {
  size: string[]
  type: string
  subtype?: string[]
  alignment: string[]
  ac: MonsterAC[]
  hp: MonsterHP
  speed: MonsterSpeed
  str: number
  dex: number
  con: number
  int: number
  wis: number
  cha: number
  save?: Record<string, number>
  skill?: Record<string, number>
  senses: string[]
  passive: number
  languages?: string[]
  cr: number | string
  trait?: MonsterTrait[]
  action?: MonsterAction[]
  legendary?: MonsterAction[]
  lair?: MonsterAction[]
  regional?: MonsterAction[]
  environment?: string[]
  url?: string
}

// ── Items ──
export interface Item extends BaseEntry {
  type: string
  rarity?: string
  cost?: { amount: number; denomination: string }
  weight?: number
  ac?: number
  stealth?: boolean
  str?: number
  hp?: number
  dmg1?: string
  dmg2?: string
  dmgType?: string
  properties?: string[]
  range?: { normal: number; long: number }
  ammo?: string
  entries?: string[]
  headerEntries?: string[]
  url?: string
}

// ── Currency ──
export interface Coin {
  cp?: number
  sp?: number
  ep?: number
  gp?: number
  pp?: number
}

export interface CurrencyValue {
  cp: number
  sp: number
  ep: number
  gp: number
  pp: number
  totalGp: number
}

// ── Equipment / Inventory ──
export interface InventoryItem extends Item {
  quantity?: number
  equipped?: boolean
  attuned?: boolean
}

// ── Character (persisted in localStorage) ──
export interface CharacterAbilityScores {
  str: number
  dex: number
  con: number
  int: number
  wis: number
  cha: number
}

export interface CharacterHitPoints {
  max: number
  current: number
  temp: number
}

export interface CharacterSpellSlots {
  [level: number]: number
}

export interface Character {
  id: string
  name: string
  playerName: string
  alignment: string
  race: Record<string, any> | null
  raceSource: string | null
  className: string
  classSource: string | null
  subclass: string | null
  subclassSource: string | null
  background: string | null
  backgroundSource: string | null
  level: number
  scores: CharacterAbilityScores
  rawScores: CharacterAbilityScores
  hp: CharacterHitPoints
  spellSlotsUsed: CharacterSpellSlots
  extraChoices: Record<string, string>
  speed: number
  proficiencies: string[]
  skillExpertise: string[]
  languages: string[]
  inventory: InventoryItem[]
  manualEdits: Record<string, string | number | boolean>
  personality?: string
  ideals?: string
  bonds?: string
  flaws?: string
  notes?: string
  createdAt: number
  updatedAt: number
}

// ── Classes ──
export interface ClassFeature extends BaseEntry {
  entries?: string[]
  headerEntries?: string[]
  prerequisite?: string[]
  special?: string[]
  url?: string
}

export interface Subclass extends BaseEntry {
  className: string
  subclassShortName: string
  entries?: string[]
  headerEntries?: string[]
  subclassFeature?: ClassFeature[]
  url?: string
}

export interface DnDClass extends BaseEntry {
  hd: { number: number; faces: number }
  proficiency: string[]
  spellcastingAbility?: string
  casterProgression?: string
  preparedSpells?: string
  preparedSpellsChange?: string
  cantripProgression?: number[]
  optionalfeatureProgression?: Array<{
    name: string
    featureType: string[]
    progression: number[]
  }>
  startingProficiencies: {
    armor: string[]
    weapons: string[]
    tools: string[]
    skill?: string[]
    toolProficiencies?: string[]
  }
  skill?: string[]
  classFeature?: ClassFeature[]
  subclass?: Subclass[]
  url?: string
}

// ── Races ──
export interface Race extends BaseEntry {
  size?: string
  speed?: number
  languages?: string[]
  darkvision?: number
  trait?: ClassFeature[]
  entries?: string[]
  headerEntries?: string[]
  subrace?: Race[]
  url?: string
}

// ── Feats ──
export interface Feat extends BaseEntry {
  entries?: string[]
  headerEntries?: string[]
  prerequisite?: string[]
  classes?: string[]
  url?: string
}

// ── Backgrounds ──
export interface Background extends BaseEntry {
  entries?: string[]
  headerEntries?: string[]
  skillProficiencies?: string[]
  toolProficiencies?: string[]
  languages?: string[]
  equipment?: string[]
  url?: string
}

// ── Conditions ──
export interface Condition extends BaseEntry {
  entries?: string[]
  headerEntries?: string[]
  url?: string
}

// ── Search result ──
export interface SearchResult {
  id: string
  dataset?: string
  type: string
  name: string
  source: string
  page?: number
  preview: string
  url?: string
}

// ── Pagination ──
export interface PaginationState {
  page: number
  pageSize: number
  total: number
}

// ── Data loader state ──
export interface DataLoadState {
  loading: boolean
  error: string | null
  loaded: boolean
}

// ── Filter type ──
export interface FilterOption {
  label: string
  value: string
  count?: number
}

export interface FiltersState {
  search: string
  source: string[]
  type: string[]
  level: string[]
  rarity: string[]
  cr: string[]
  alignment: string[]
  school: string[]
}

// ── View type ──
export type ViewType = 'list' | 'grid' | 'card'
