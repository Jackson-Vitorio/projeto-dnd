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

/** Separa as opções de bônus de atributo em fixos e escolhas. */
export function abilityOptions(source: Any | null | undefined) {
  const block: Any = source?.ability?.[0] ? source.ability : []
  const fixed: Record<string, number> = {}
  const picks: { from: string[]; amount: number }[] = []
  // Raças com sub-raça têm um bloco de cada; antecedentes 2024 têm blocos alternativos (usa o primeiro).
  const blocks = source?.raceName ? block : block.slice(0, 1)
  for (const b of blocks as Any[]) {
    for (const a of ABILITY_ABVS) if (b[a]) fixed[a] = (fixed[a] || 0) + b[a]
    const c = b.choose
    if (c?.weighted) for (const w of c.weighted.weights) picks.push({ from: c.weighted.from, amount: w })
    else if (c?.from) for (let i = 0; i < (c.count || 1); i++) picks.push({ from: c.from, amount: c.amount || 1 })
  }
  return { fixed, picks }
}

export function raceSpeed(race: Any | null | undefined): number {
  const s = race?.speed
  return typeof s === "number" ? s : s?.walk || 30
}

export function fixedProficiencies(list: Any[] | undefined): string[] {
  return Object.keys(list?.[0] || {}).filter((k) => list![0][k] === true)
}

/** Perícias do antecedente em inglês, no mesmo formato das de classe. */
export function backgroundSkills(bg: Any | null | undefined): string[] {
  const wanted = fixedProficiencies(bg?.skillProficiencies)
  return Object.keys(SKILL_KEY_TO_PT).filter((k) => wanted.includes(k.toLowerCase()))
}

export function languagesOf(...sources: (Any | null | undefined)[]): string[] {
  return [...new Set(sources.flatMap((s) => fixedProficiencies(s?.languageProficiencies)))]
}

export function hitPoints(className: string, level: number, con: number): number {
  const hd = CLASS_HIT_DICE[className as keyof typeof CLASS_HIT_DICE] || 8
  const mod = calcMod(con)
  return Math.max(level, hd + mod + (level - 1) * (hd / 2 + 1 + mod))
}

export function totalScore(char: Any, abv: string): number {
  return (char.scores?.[abv] || 10) + (char.rawScores?.[abv] || 0)
}

export function armorClass(char: Any): number {
  const dex = calcMod(totalScore(char, "dex"))
  const type = String(char.armor?.type || "").split("|")[0]
  const bonus = type === "HA" ? 0 : type === "MA" ? Math.min(2, dex) : dex
  return (char.armor?.ac || 10) + bonus + (char.shield?.ac || 0)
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
