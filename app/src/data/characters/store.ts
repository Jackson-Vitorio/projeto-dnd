/**
 * Store ÚNICO de personagens (localStorage).
 * Antes existiam dois stores com chaves diferentes ("5etools_characters" e "projeto-dnd_characters"):
 * a criação/ficha gravava numa e a lista lia da outra, por isso "as fichas não salvavam".
 */
type Char = Record<string, any>

const KEY = "5etools_characters"
const LEGACY_KEY = "projeto-dnd_characters"
const MIGRATED_KEY = "5etools_characters_migrated_v2"
export const SAVE_ERROR_EVENT = "characters:save-error"

const genId = () => `char_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v)
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : [])
const numOr = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : Number(v) || d)

/** Garante todos os campos (fichas antigas ou de outro modelo continuam abrindo). Não muta a entrada. */
export function normalizeCharacter(raw: Char): Char {
  const c: Char = { ...raw }
  c.id = typeof c.id === "string" && /^[a-zA-Z0-9_-]+$/.test(c.id) ? c.id : genId()
  c.name = typeof c.name === "string" ? c.name : String(c.name ?? "")
  c.level = Math.min(20, Math.max(1, Math.round(numOr(c.level, 1))))
  c.scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...(isObj(c.scores) ? c.scores : {}) }
  c.rawScores = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0, ...(isObj(c.rawScores) ? c.rawScores : {}) }
  c.hp = { max: 0, current: 0, temp: 0, ...(isObj(c.hp) ? c.hp : {}) }
  for (const k of ["weapons", "armors", "shields", "spells", "features", "proficiencies", "skillExpertise", "languages", "sheetOrder"]) c[k] = arr(c[k])
  c.manualEdits = isObj(c.manualEdits) ? c.manualEdits : {}
  c.uses = isObj(c.uses) ? c.uses : {}
  c.spellSlotsUsed = isObj(c.spellSlotsUsed) ? c.spellSlotsUsed : {}
  c.extraChoices = isObj(c.extraChoices) ? c.extraChoices : {}
  c.currency = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0, ...(isObj(c.currency) ? c.currency : {}) }

  // itens: aceita strings, objetos ou o "inventory" do modelo antigo
  let items = arr(c.items)
  if (items.length === 0 && Array.isArray(c.inventory)) items = c.inventory
  c.items = items
    .map((it) => (typeof it === "string" ? { name: it, quantity: 1 } : isObj(it) ? it : null))
    .filter((it): it is Char => !!it && typeof it.name === "string" && it.name.length > 0)
  if (typeof c.inventory === "string" && !c.inventoryNotes) c.inventoryNotes = c.inventory

  // armadura/escudo únicos do modelo antigo viram itens equipados das listas novas
  if (isObj(c.armor) && c.armors.length === 0) c.armors = [{ name: c.armor.name || "Armadura", ac: Number(c.armor.ac) || 10, type: c.armor.type || "", equipped: true }]
  if (isObj(c.shield) && c.shields.length === 0) c.shields = [{ name: c.shield.name || "Escudo", ac: Number(c.shield.ac) || 2, equipped: true }]
  c.armor = null
  c.shield = null

  // datas: mantém os dois pares de nomes
  const created = numOr(c.created ?? c.createdAt, Date.now())
  const updated = numOr(c.updated ?? c.updatedAt, created)
  c.created = c.createdAt = created
  c.updated = c.updatedAt = updated
  return c
}

function readList(key: string): Char[] {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isObj) : []
  } catch (e) {
    console.error(`Erro ao ler fichas (${key}):`, e)
    return []
  }
}

function write(all: Char[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
    return true
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    console.error("Erro ao salvar fichas:", e)
    CharactersStore.lastError = message
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SAVE_ERROR_EVENT, { detail: message }))
    return false
  }
}

/** Traz para a chave única as fichas gravadas pela lista antiga (uma vez; não apaga a chave antiga). */
function migrateLegacy() {
  try {
    if (localStorage.getItem(MIGRATED_KEY)) return
    const legacy = readList(LEGACY_KEY)
    if (legacy.length) {
      const current = readList(KEY)
      const ids = new Set(current.map((c) => c.id))
      const extra = legacy.filter((c) => !ids.has(c.id))
      if (extra.length) write([...current, ...extra])
    }
    localStorage.setItem(MIGRATED_KEY, "1")
  } catch (e) {
    console.error("Migração de fichas falhou:", e)
  }
}

export const CharactersStore = {
  lastError: "" as string,

  getAll(): Char[] {
    migrateLegacy()
    return readList(KEY).map(normalizeCharacter)
  },

  getById(id: string): Char | null {
    return CharactersStore.getAll().find((c) => c.id === id) || null
  },

  /** Grava (cria ou atualiza pelo id). Devolve a ficha normalizada; em falha de gravação, dispara SAVE_ERROR_EVENT. */
  save(character: Char): Char {
    const all = CharactersStore.getAll()
    const now = Date.now()
    const next = normalizeCharacter({ ...character, updated: now, updatedAt: now })
    const ix = all.findIndex((c) => c.id === next.id)
    if (ix >= 0) all[ix] = next
    else all.push(next)
    CharactersStore.lastError = ""
    write(all)
    return next
  },

  remove(id: string): boolean {
    const all = CharactersStore.getAll()
    const rest = all.filter((c) => c.id !== id)
    if (rest.length === all.length) return false
    return write(rest)
  },

  clearAll(): void {
    try { localStorage.removeItem(KEY) } catch { /* ignora */ }
  },

  export(): string {
    return JSON.stringify(CharactersStore.getAll(), null, 2)
  },

  /** Importa um JSON (lista de fichas), mesclando por id. Devolve as fichas importadas. */
  import(json: string): Char[] {
    const parsed = JSON.parse(json)
    const list = (Array.isArray(parsed) ? parsed : [parsed]).filter(isObj)
    if (!list.length) throw new Error("O arquivo não contém fichas.")
    const all = CharactersStore.getAll()
    const imported = list.map((c) => normalizeCharacter(c))
    for (const c of imported) {
      const ix = all.findIndex((x) => x.id === c.id)
      if (ix >= 0) all[ix] = c
      else all.push(c)
    }
    if (!write(all)) throw new Error(CharactersStore.lastError || "Não foi possível gravar.")
    return imported
  },
}
