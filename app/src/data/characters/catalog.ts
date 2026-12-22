import { loadItems } from "@/data/characters/compendium"
import { DMG_TYPE_PT, WEAPON_PROP_PT, newId } from "@/components/characters/sheet/calc"
import { stripMarkup } from "@/utils/format"

type Any = Record<string, any>
export type CatalogKind = "weapon" | "armor" | "item"

let cache: Promise<Any[]> | null = null
export const loadCatalog = (): Promise<Any[]> => (cache ??= loadItems().catch((e) => { cache = null; throw e }))

const baseType = (it: Any) => String(it.type || "").split("|")[0]
export const isWeapon = (it: Any) => !!it.dmg1 || it.weapon === true || ["M", "R"].includes(baseType(it)) && !!it.weaponCategory
export const isShield = (it: Any) => baseType(it) === "S"
export const isArmor = (it: Any) => ["LA", "MA", "HA"].includes(baseType(it))

export function filterCatalog(all: Any[], kind: CatalogKind): Any[] {
  if (kind === "weapon") return all.filter(isWeapon)
  if (kind === "armor") return all.filter((i) => isArmor(i) || isShield(i))
  return all.filter((i) => !isWeapon(i) && !isArmor(i) && !isShield(i))
}

const asNumber = (v: unknown) => Number(String(v ?? "").replace("+", "")) || 0
const shortText = (it: Any) => stripMarkup(it.entries ?? it.additionalEntries ?? "").slice(0, 600)

export function toWeapon(it: Any): Any {
  const codes: string[] = (Array.isArray(it.property) ? it.property : []).map((p: unknown) => String(typeof p === "string" ? p : (p as Any)?.uid || "").split("|")[0]).filter(Boolean)
  const ranged = baseType(it) === "R"
  return {
    id: newId(), name: it.name, source: it.source || "", type: ranged ? "ranged" : "melee",
    dmg1: stripMarkup(it.dmg1) || "1", dmg2: it.dmg2 ? stripMarkup(it.dmg2) : "", dmgType: DMG_TYPE_PT[it.dmgType] || it.dmgType || "",
    propertyCodes: codes, properties: codes.map((c) => WEAPON_PROP_PT[c] || c),
    modifier: ranged ? "dex" : "str", proficient: true, bonusWeapon: asNumber(it.bonusWeapon),
    weight: Number(it.weight) || 0, value: Number(it.value) || 0, rarity: it.rarity && it.rarity !== "none" ? it.rarity : "", desc: shortText(it), equipped: false,
  }
}

export function toArmor(it: Any): Any {
  return {
    id: newId(), name: it.name, source: it.source || "", ac: Number(it.ac) || 10, type: baseType(it) || "LA",
    bonusAc: asNumber(it.bonusAc), stealth: it.stealth === true, strength: it.strength ? String(it.strength) : "",
    weight: Number(it.weight) || 0, value: Number(it.value) || 0, rarity: it.rarity && it.rarity !== "none" ? it.rarity : "", desc: shortText(it), equipped: false,
  }
}

export function toShield(it: Any): Any {
  return {
    id: newId(), name: it.name, source: it.source || "", ac: Number(it.ac) || 2, bonusAc: asNumber(it.bonusAc),
    weight: Number(it.weight) || 0, value: Number(it.value) || 0, rarity: it.rarity && it.rarity !== "none" ? it.rarity : "", desc: shortText(it), equipped: false,
  }
}

export function toGear(it: Any): Any {
  return { id: newId(), name: it.name, source: it.source || "", quantity: 1, weight: Number(it.weight) || 0, value: Number(it.value) || 0, rarity: it.rarity && it.rarity !== "none" ? it.rarity : "", desc: shortText(it) }
}
