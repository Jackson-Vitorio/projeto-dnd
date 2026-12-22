import { ABILITY_ABVS, calcMod, calcProfBonus } from "@/data/characters/constants"
import { totalScore } from "@/data/characters/compendium"

export type Any = Record<string, any>

export const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))

/** "+3", " -1 ", "5", "2,5" → número; texto inválido → null. */
export function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null
  if (typeof v !== "string") return null
  const t = v.trim().replace(",", ".").replace(/^\+/, "")
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null
}

/** Compara valores ignorando formatação ("+3" == 3 == "3"). */
export function sameValue(a: unknown, b: unknown): boolean {
  const na = num(a)
  const nb = num(b)
  if (na !== null && nb !== null) return na === nb
  return String(a ?? "").trim() === String(b ?? "").trim()
}

/**
 * Valor exibido de um campo: o editado só vale (e só é destacado) se for DIFERENTE do calculado.
 * Editar para o mesmo valor do calculado não conta como edição.
 */
export function resolveField(manualEdits: Any | undefined, field: string, computed: number | string): { value: number | string; edited: boolean } {
  const manual = manualEdits?.[field]
  if (manual === undefined || manual === null || manual === "" || sameValue(manual, computed)) return { value: computed, edited: false }
  const n = num(manual)
  return { value: n !== null ? n : String(manual), edited: true }
}

export const DMG_TYPE_PT: Record<string, string> = {
  A: "Ácido", B: "Contundente", C: "Frio", F: "Ígneo", O: "Energia", L: "Elétrico", N: "Necrótico",
  P: "Perfurante", I: "Venenoso", Y: "Psíquico", R: "Radiante", S: "Cortante", T: "Trovejante",
}

export const WEAPON_PROP_PT: Record<string, string> = {
  A: "Munição", AF: "Automática", BF: "Rajada", F: "Acuidade", H: "Pesada", L: "Leve", LD: "Carregamento",
  R: "Alcance", RLD: "Recarga", S: "Especial", T: "Arremesso", "2H": "Duas mãos", V: "Versátil", ER: "Alcance estendido",
}

export function weaponAbility(char: Any, w: Any): string {
  if (typeof w.modifier === "string" && ABILITY_ABVS.includes(w.modifier)) return w.modifier
  const codes: string[] = (w.propertyCodes || []).map((p: string) => String(p).split("|")[0])
  if (codes.includes("F")) return calcMod(totalScore(char, "dex")) > calcMod(totalScore(char, "str")) ? "dex" : "str"
  return w.type === "ranged" ? "dex" : "str"
}

export const bonusNumber = (v: unknown) => num(String(v ?? 0).replace(/^\+/, "")) ?? 0

/** "1d8" + 3 → "1d8+3"; "1" + 3 → "4" (ataque desarmado). */
export function damageLabel(dmg1: string, flat: number): string {
  if (/^\d+$/.test(String(dmg1).trim())) return String(Math.max(0, Number(dmg1) + flat))
  return `${dmg1}${flat > 0 ? `+${flat}` : flat < 0 ? String(flat) : ""}`
}

export function weaponStats(char: Any, w: Any) {
  const level = char.level || 1
  const ability = weaponAbility(char, w)
  const mod = calcMod(totalScore(char, ability))
  const magic = bonusNumber(w.bonusWeapon)
  const attack = mod + (w.proficient === false ? 0 : calcProfBonus(level)) + magic + bonusNumber(w.attackExtra)
  const flat = mod + magic + bonusNumber(w.damageExtra)
  const dmg1 = String(w.dmg1 || "1")
  return { ability, attack, flat, dmg1, dmgLabel: damageLabel(dmg1, flat), dmgType: String(w.dmgType || "") }
}

export const COIN_KEYS = ["pp", "gp", "ep", "sp", "cp"] as const
export const COIN_LABELS: Record<string, string> = { pp: "Platina", gp: "Ouro", ep: "Electro", sp: "Prata", cp: "Cobre" }
const COIN_IN_GP: Record<string, number> = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 }

export function coinsInGp(currency: Any | undefined): number {
  return COIN_KEYS.reduce((sum, k) => sum + (Number(currency?.[k]) || 0) * COIN_IN_GP[k], 0)
}

/** Peso carregado (lb): itens, armas, armaduras e escudos que têm "weight". */
export function carriedWeight(char: Any): number {
  const sum = (list: Any[], qty = false) => (list || []).reduce((s, i) => s + (Number(i?.weight) || 0) * (qty ? Number(i?.quantity) || 1 : 1), 0)
  return sum(char.weapons) + sum(char.armors) + sum(char.shields) + sum(char.items, true)
}

export const capacityLb = (char: Any) => totalScore(char, "str") * 15

export const newId = () => `i_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
