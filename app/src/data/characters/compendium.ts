import { useEffect, useState } from "react"
import { ABILITY_ABVS, CLASS_HIT_DICE, SKILL_KEY_TO_PT, calcMod } from "./constants"

// Os JSON do projeto antigo precisam estar em app/public/data/
const BASE = "/data/"
type Any = Record<string, any>
const cache = new Map<string, Promise<any>>()

function getJson(path: string): Promise<any> {
  let p = cache.get(path)
  if (!p) {
    p = fetch(BASE + path).then((r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return p
}

/** Resolve _copy de forma simples: herda os campos da entrada original. */
function resolveCopies(list: Any[]): Any[] {
  return list.map((x) => {
    if (!x._copy) return x
    const base = list.find((b) => b.name === x._copy.name && b.source === x._copy.source)
    return base ? { ...base, ...x } : x
  })
}

export async function loadRaces(): Promise<Any[]> {
  const json = await getJson("races.json")
  const races = resolveCopies(json.race || [])
  const out: Any[] = []
  for (const race of races) {
    const subs = (json.subrace || []).filter((s: Any) => s.raceName === race.name && s.raceSource === race.source)
    if (!subs.length) out.push(race)
    for (const sub of subs) {
      out.push({
        ...race,
        ...sub,
        name: sub.name ? `${race.name} (${sub.name})` : race.name,
        source: sub.source || race.source,
        baseName: race.name,
        ability: [...(race.ability || []).slice(0, 1), ...(sub.ability || []).slice(0, 1)],
        entries: [...(race.entries || []), ...(sub.entries || [])],
      })
    }
  }
  return out.sort(byName)
}

export async function loadBackgrounds(): Promise<Any[]> {
  const json = await getJson("backgrounds.json")
  return resolveCopies(json.background || []).sort(byName)
}

export async function loadClasses(): Promise<Any[]> {
  const index: Record<string, string> = await getJson("class/index.json")
  const files = await Promise.all(Object.values(index).map((f) => getJson(`class/${f}`)))
  return files
    .flatMap((json) =>
      (json.class || []).map((cls: Any) => {
        const mine = (x: Any) => x.className === cls.name && x.classSource === cls.source
        return {
          ...cls,
          subclasses: (json.subclass || []).filter(mine),
          features: (json.classFeature || []).filter(mine),
          subclassFeatures: (json.subclassFeature || []).filter(mine),
        }
      }),
    )
    .filter((c) => c.name in CLASS_HIT_DICE)
    .sort(byName)
}

export async function loadSpells(): Promise<Any[]> {
  const index: Record<string, string> = await getJson("spells/index.json")
  const files = await Promise.all(Object.values(index).map((f) => getJson(`spells/${f}`)))
  return files.flatMap((j) => j.spell || []).sort((a, b) => a.level - b.level || byName(a, b))
}

export async function loadItems(): Promise<Any[]> {
  const [items, base] = await Promise.all([getJson("items.json"), getJson("items-base.json")])
  return [...(base.baseitem || []), ...(items.item || [])].sort(byName)
}

export const loadSpellLookup = (): Promise<Any> => getJson("generated/gendata-spell-source-lookup.json")

export function useLoad<T>(loader: () => Promise<T>) {
  const [value, setValue] = useState<T | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    let alive = true
    loader().then(
      (v) => alive && setValue(v),
      (e) => alive && setError(String(e.message || e)),
    )
    return () => { alive = false }
  }, [loader])
  return { value, error }
}

export const byName = (a: Any, b: Any) => String(a.name).localeCompare(String(b.name))
export const keyOf = (x: Any) => `${x.name}|${x.source}`

/** Converte as tags {@...} do 5etools em texto puro. */
export function clean(text: string): string {
  let out = String(text)
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\{@(\w+)\s?([^{}]*)\}/g, (_m, tag, body) => {
      const p = String(body).split("|")
      if (tag === "h") return "Acerto: "
      if (tag === "dc") return `CD ${p[0]}`
      if (tag === "hit") return `+${p[0]}`
      return p[2] || p[0]
    })
  }
  return out
}

export function entryText(e: any): string {
  if (e == null) return ""
  if (typeof e === "string" || typeof e === "number") return clean(String(e))
  if (Array.isArray(e)) return e.map(entryText).filter(Boolean).join("\n")
  if (e.type === "table") {
    return [e.caption, ...(e.rows || []).map((r: any) => (Array.isArray(r) ? r.map(entryText).join(" — ") : entryText(r.row)))]
      .filter(Boolean)
      .join("\n")
  }
  const body = entryText(e.entries ?? e.items ?? e.entry)
  return e.name ? `${clean(e.name)}: ${body}` : body
}

/**
 * Os dados traduzidos trazem as abreviações de atributo escritas como palavras dentro de listas
 * ("con" virou "golpe", "int" "interno", "wis" "sabia", "cha" "você"). Normaliza tudo para str/dex/con/int/wis/cha.
 */
const ABILITY_ALIASES: Record<string, string> = {
  golpe: "con", interno: "int", sabia: "wis", "você": "cha", voce: "cha",
  strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha",
  "força": "str", forca: "str", destreza: "dex", "constituição": "con", constituicao: "con",
  "inteligência": "int", inteligencia: "int", sabedoria: "wis", carisma: "cha",
}

export function normalizeAbilityKey(key: unknown): string {
  const raw = String(key ?? "").trim().toLowerCase()
  const mapped = ABILITY_ALIASES[raw] ?? raw
  return (ABILITY_ABVS as readonly string[]).includes(mapped) ? mapped : ""
}

const normalizeList = (list: unknown): string[] =>
  [...new Set((Array.isArray(list) ? list : []).map(normalizeAbilityKey).filter(Boolean))]

export interface AbilityPick { from: string[]; amount: number }
export interface AbilityOptions {
  fixed: Record<string, number>
  picks: AbilityPick[]
  /** Alternativas excludentes (ex.: antecedente 2024 "+2/+1" ou "+1/+1/+1"). Vazio = sem escolha de modo. */
  modes: string[]
  mode: number
  /** Escolha livre ("Customizando a origem"): raças com lineage e sem bônus próprio. */
  free: boolean
}

const shortAbility = (a: string) => ({ str: "For", dex: "Des", con: "Con", int: "Int", wis: "Sab", cha: "Car" } as Record<string, string>)[a] || a

function blockParts(block: Any): { fixed: Record<string, number>; picks: AbilityPick[] } {
  const fixed: Record<string, number> = {}
  const picks: AbilityPick[] = []
  for (const a of ABILITY_ABVS) if (typeof block?.[a] === "number" && block[a] !== 0) fixed[a] = block[a]
  const choose = block?.choose
  if (choose?.weighted) {
    const from = normalizeList(choose.weighted.from)
    for (const w of Array.isArray(choose.weighted.weights) ? choose.weighted.weights : []) picks.push({ from: from.length ? from : [...ABILITY_ABVS], amount: Number(w) || 1 })
  } else if (choose?.from) {
    const from = normalizeList(choose.from)
    for (let i = 0; i < (Number(choose.count) || 1); i++) picks.push({ from: from.length ? from : [...ABILITY_ABVS], amount: Number(choose.amount) || 1 })
  }
  return { fixed, picks }
}

function describeBlock(block: Any): string {
  const { fixed, picks } = blockParts(block)
  const parts = Object.entries(fixed).map(([a, n]) => `${shortAbility(a)} ${n > 0 ? "+" : ""}${n}`)
  if (picks.length) parts.push(picks.map((p) => `+${p.amount}`).join(" / ") + " à escolha")
  return parts.join(", ") || "Sem bônus"
}

/**
 * Bônus de atributo de uma raça/antecedente, já separado em fixos e escolhas.
 * - raça + sub-raça mesclada (tem raceName): os blocos SOMAM;
 * - vários blocos numa mesma origem: são ALTERNATIVAS (parâmetro mode escolhe);
 * - sem "ability" mas com "lineage": escolha livre +2/+1 ou +1/+1/+1.
 */
export function abilityOptions(source: Any | null | undefined, mode = 0): AbilityOptions {
  const blocks: Any[] = (Array.isArray(source?.ability) ? source.ability : []).filter((b: unknown) => b && typeof b === "object")
  const empty: AbilityOptions = { fixed: {}, picks: [], modes: [], mode: 0, free: false }
  if (!source) return empty

  if (blocks.length === 0) {
    if (!source.lineage) return empty
    const all = [...ABILITY_ABVS] as string[]
    const m = mode === 1 ? 1 : 0
    return {
      fixed: {},
      picks: m === 0 ? [{ from: all, amount: 2 }, { from: all, amount: 1 }] : [1, 2, 3].map(() => ({ from: all, amount: 1 })),
      modes: ["+2 / +1 (dois atributos)", "+1 / +1 / +1 (três atributos)"],
      mode: m,
      free: true,
    }
  }

  const additive = Boolean(source.raceName)
  const alternatives = !additive && blocks.length > 1
  const m = alternatives ? Math.min(Math.max(0, mode), blocks.length - 1) : 0
  const used = alternatives ? [blocks[m]] : blocks
  const fixed: Record<string, number> = {}
  const picks: AbilityPick[] = []
  for (const block of used) {
    const part = blockParts(block)
    for (const [a, n] of Object.entries(part.fixed)) fixed[a] = (fixed[a] || 0) + n
    picks.push(...part.picks)
  }
  return { fixed, picks, modes: alternatives ? blocks.map(describeBlock) : [], mode: m, free: false }
}

export function raceSpeed(race: Any | null | undefined): number {
  const s = race?.speed
  return typeof s === "number" ? s : s?.walk || 30
}

export function fixedProficiencies(list: Any[] | undefined): string[] {
  const out: string[] = []
  for (const entry of (list || [])) {
    if (!entry || typeof entry !== "object") continue
    for (const [k, v] of Object.entries(entry)) {
      if (v === true) out.push(k)
    }
  }
  return out
}

/** Perícias do antecedente em inglês, no mesmo formato das de classe. */
export function backgroundSkills(bg: Any | null | undefined): string[] {
  const wanted = fixedProficiencies(bg?.skillProficiencies)
  return Object.keys(SKILL_KEY_TO_PT).filter((k) => wanted.includes(k.toLowerCase()))
}

/** Perícias fixas da raça em inglês, no mesmo formato das de classe. */
export function raceSkills(race: Any | null | undefined): string[] {
  const wanted = fixedProficiencies(race?.skillProficiencies)
  return Object.keys(SKILL_KEY_TO_PT).filter((k) => wanted.includes(k.toLowerCase()))
}

// Os nomes em "choose" vieram de tradução automática.
const SKILL_ALIASES: Record<string, string> = {
  "acrobacias": "Acrobatics", "manejo de animais": "Animal Handling", "arcano": "Arcana", "atletismo": "Athletics",
  "engano": "Deception", "história": "History", "visão": "Insight", "intimidação": "Intimidation",
  "investigação": "Investigation", "remédio": "Medicine", "natureza": "Nature", "percepção": "Perception",
  "desempenho": "Performance", "persuasão": "Persuasion", "religião": "Religion", "prestidigitação": "Sleight of Hand",
  "furtivo": "Stealth", "sobrevivência": "Survival",
}

/** Perícias que a raça ou o antecedente mandam ESCOLHER. */
export function skillChoices(source: Any | null | undefined): { count: number; from: string[] } | null {
  const all = Object.keys(SKILL_KEY_TO_PT)
  const entry = (source?.skillProficiencies || []).find((e: Any) => e?.choose || e?.any)
  if (!entry) return null
  if (entry.any) return { count: Number(entry.any), from: all }
  const wanted: string[] = (entry.choose.from || []).map((n: string) => SKILL_ALIASES[n] || n)
  const from = all.filter((k) => wanted.includes(k) || wanted.includes(k.toLowerCase()))
  return { count: Number(entry.choose.count) || 1, from: from.length ? from : all }
}

export function languagesOf(...sources: (Any | null | undefined)[]): string[] {
  return [...new Set(sources.flatMap((s) => fixedProficiencies(s?.languageProficiencies)))]
}

const isDraconic = (char: Any) => char.className === "Sorcerer" && /draconic|dracônic/i.test(String(char.subclass || ""))

/** PV extra por nível: Anão da Colina e Feitiçaria Dracônica. */
export const hasBonus = (char: Any, id: string): boolean => (char.bonusFlags || []).includes(id)

export function hpBonus(char: Any, level: number): number {
  const hill = /dwarf \(hill\)|anão \(colina\)/i.test(String(char.race?.name || ""))
  return ((hill ? 1 : 0) + (isDraconic(char) ? 1 : 0) + (hasBonus(char, "tough") ? 2 : 0)) * level
}

export function hitPoints(className: string, level: number, con: number): number {
  const hd = CLASS_HIT_DICE[className as keyof typeof CLASS_HIT_DICE] || 8
  const mod = calcMod(con)
  return Math.max(level, hd + mod + (level - 1) * (hd / 2 + 1 + mod))
}

/** Valor base do atributo (sem edição manual): pontos + bônus de raça/antecedente. */
export function computedScore(char: Any, abv: string): number {
  return (char.scores?.[abv] || 10) + (char.rawScores?.[abv] || 0)
}

/** Valor efetivo do atributo: se o usuário editou (numérico), vale a edição; senão o calculado. */
export function totalScore(char: Any, abv: string): number {
  const manual = char.manualEdits?.[`attr_${abv}`]
  if (manual !== undefined && manual !== null && manual !== "") {
    const n = Number(String(manual).trim().replace(",", ".").replace(/^\+/, ""))
    if (Number.isFinite(n)) return n
  }
  return computedScore(char, abv)
}

const bonusNum = (v: unknown) => Number(String(v ?? 0).replace("+", "")) || 0

/** CA a partir da armadura e do escudo EQUIPADOS (listas armors/shields); sem armadura: 10 + Des. */
export function armorClass(char: Any): number {
  const dex = calcMod(totalScore(char, "dex"))
  const armor = (char.armors || []).find((a: Any) => a?.equipped)
  const shield = (char.shields || []).find((s: Any) => s?.equipped)
  const race = String(char.race?.baseName || char.race?.name || "")
  const con = calcMod(totalScore(char, "con"))
  const shieldAc = shield ? (Number(shield.ac) || 2) + bonusNum(shield.bonusAc) : 0
  const racial = race === "Warforged" ? 1 : 0
  if (race === "Tortle") return 17 + shieldAc
  let ac: number
  if (armor) {
    const type = String(armor.type || "").split("|")[0]
    const dexBonus = type === "HA" ? 0 : type === "MA" ? Math.min(2, dex) : dex
    ac = (Number(armor.ac) || 10) + bonusNum(armor.bonusAc) + dexBonus
  } else {
    // Sem armadura: vale a melhor fórmula disponível.
    const options = [10 + dex]
    if (["Lizardfolk", "Autognome", "Thri-kreen"].includes(race)) options.push(13 + dex)
    if (race === "Loxodon") options.push(12 + con)
    if (char.className === "Barbarian") options.push(10 + dex + con)
    if (char.className === "Monk" && !shield) options.push(10 + dex + calcMod(totalScore(char, "wis")))
    if (isDraconic(char)) {
      if (char.classSource !== "XPHB") options.push(13 + dex)
      else if ((char.level || 1) >= 3) options.push(10 + dex + calcMod(totalScore(char, "cha")))
    }
    ac = Math.max(...options)
  }
  return ac + shieldAc + racial + (armor && hasBonus(char, "defense") ? 1 : 0)
}

/** PV máximo: valor definido pelo usuário (hp.maxOverride) ou o calculado pela classe/nível/Con. */
export function maxHp(char: Any): number {
  const override = Number(char.hp?.maxOverride)
  if (Number.isFinite(override) && override > 0) return override
  return hitPoints(char.className, char.level || 1, totalScore(char, "con")) + hpBonus(char, char.level || 1)
}

const FULL_SLOTS = [
  [], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
]

/** Índice 0 = espaços de 1º círculo. */
export function spellSlots(className: string, level: number): number[] {
  if (["Bard", "Cleric", "Druid", "Sorcerer", "Wizard"].includes(className)) return FULL_SLOTS[level] || []
  if (className === "Artificer") return FULL_SLOTS[Math.ceil(level / 2)] || []
  if (className === "Paladin" || className === "Ranger") return level < 2 ? [] : FULL_SLOTS[Math.ceil(level / 2)] || []
  if (className === "Warlock") {
    const circle = Math.min(5, Math.ceil(level / 2))
    const count = level >= 17 ? 4 : level >= 11 ? 3 : level >= 2 ? 2 : 1
    return Array.from({ length: circle }, (_, i) => (i === circle - 1 ? count : 0))
  }
  return []
}

export function spellIsFromClass(lookup: Any, spell: Any, char: Any): boolean {
  const info = lookup?.[String(spell.source).toLowerCase()]?.[String(spell.name).toLowerCase()]
  if (!info) return false
  if (Object.values(info.class || {}).some((c: any) => c[char.className])) return true
  const short = char.subclass?.shortName
  return !!short && Object.values(info.subclass || {}).some((c: any) =>
    Object.values(c[char.className] || {}).some((s: any) => s[short]),
  )
}
