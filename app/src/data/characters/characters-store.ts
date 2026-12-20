import type { Character } from '@/types'

const STORAGE_KEY = 'projeto-dnd_characters'

export const CharactersStore = {
  /** Retorna todos os personagens armazenados. */
  getAll(): Character[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as Character[]) : []
    } catch (e) {
      console.error('Erro ao ler personagens:', e)
      return []
    }
  },

  /** Busca um personagem pelo ID. */
  getById(id: string): Character | null {
    return this.getAll().find((c) => c.id === id) || null
  },

  /** Salva ou atualiza um personagem. */
  save(character: Partial<Character> & { name: string }): Character {
    const all = this.getAll()
    const now = Date.now()

    const base: Omit<Character, 'name'> & { name?: string } = {
      id: crypto.randomUUID?.() ?? `char_${now}_${Math.random().toString(36).slice(2, 11)}`,
      playerName: '',
      alignment: '',
      race: null,
      raceSource: null,
      className: '',
      classSource: null,
      subclass: null,
      subclassSource: null,
      background: null,
      backgroundSource: null,
      level: 1,
      scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      rawScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      hp: { max: 0, current: 0, temp: 0 },
      spellSlotsUsed: {},
      extraChoices: {},
      speed: 30,
      proficiencies: [],
      skillExpertise: [],
      languages: [],
      inventory: [],
      manualEdits: {},
      createdAt: now,
      updatedAt: now,
      ...character,
    }

    const next: Character = {
      ...base,
      name: (base.name || character.name || '').trim(),
      updatedAt: now,
      createdAt: character.createdAt ?? now,
      id: character.id ?? base.id,
    }

    const ix = all.findIndex((c) => c.id === next.id)
    if (ix >= 0) {
      all[ix] = next
    } else {
      all.push(next)
    }

    this._write(all)
    return next
  },

  /** Remove um personagem pelo ID. */
  remove(id: string): boolean {
    const all = this.getAll()
    const filtered = all.filter((c) => c.id !== id)
    if (filtered.length === all.length) return false
    this._write(filtered)
    return true
  },

  /** Limpa todos os personagens. */
  clearAll(): void {
    localStorage.removeItem(STORAGE_KEY)
  },

  /** Exporta todos os personagens como JSON. */
  export(): string {
    return JSON.stringify(this.getAll(), null, 2)
  },

  /** Importa personagens de uma string JSON. */
  import(json: string): Character[] {
    const parsed = JSON.parse(json) as Character[]
    const all = this.getAll()
    const now = Date.now()
    const imported: Character[] = parsed.map((c) => ({
      ...c,
      id: crypto.randomUUID?.() ?? `char_${now}_${Math.random().toString(36).slice(2, 11)}`,
      createdAt: c.createdAt ?? now,
      updatedAt: now,
    }))
    this._write([...all, ...imported])
    return imported
  },

  /** Calcula o modificador de atributo. */
  modifier(score: number): number {
    return Math.floor((score - 10) / 2)
  },

  /** Calcula o bônus de proficiência baseado no nível. */
  proficiencyBonus(level: number): number {
    return Math.ceil((level + 7) / 4)
  },

  /** Calcula pontos de vida com base em dado de vida e constituição. */
  hpFromHitDie(hitDie: number, level: number, conModifier: number, fixedHp?: number): { max: number; formula: string } {
    if (fixedHp != null) return { max: fixedHp, formula: `${fixedHp} fixo` }
    const avg = Math.floor(hitDie / 2) + 1
    const perLevel = avg + conModifier
    const max = hitDie + perLevel * (level - 1)
    return { max, formula: `1d${hitDie} + ${perLevel} × ${level - 1} níveis` }
  },

  _write(all: Character[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
    } catch (e) {
      console.error('Erro ao salvar personagens:', e)
    }
  },
}
