/**
 * Parser baseado no 5etools antigo (Parser)
 * Funções de utilidade para formatação de dados D&D
 */

import type { BaseEntry } from "@/types"
import { StrUtil } from "@/utils/strutil"

export class Parser {
  // ── Damage Types ──
  static DMG_TYPES = [
    "acid", "bludgeoning", "cold", "fire", "force", "lightning",
    "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder",
  ]

  // ── Spell School Abbreviations ──
  static spSchoolAbvToStyle(school: string): string {
    const styles: Record<string, string> = {
      A: "sp__school--abjuration",
      C: "sp__school--conjuration",
      D: "sp__school--divination",
      E: "sp__school--enchantment",
      V: "sp__school--evocation",
      I: "sp__school--illusion",
      N: "sp__school--necromancy",
      T: "sp__school--transmutation",
    }
    return styles[school] || ""
  }

  static spSchoolAndSubschoolsAbvsShort(school: string): string {
    const full: Record<string, string> = {
      A: "Abjur.", C: "Conj.", D: "Div.", E: "Evo.",
      V: "Evo.", I: "Ilus.", N: "Necro.", T: "Trans.",
    }
    return full[school] || school
  }

  static spSchoolAndSubschoolsAbvsToFull(school: string): string {
    const full: Record<string, string> = {
      A: "Abjuração", C: "Conjuração", D: "Adivinhação", E: "Evocação",
      V: "Evocação", I: "Ilusão", N: "Necromancia", T: "Transmutação",
    }
    return full[school] || school
  }

  static spRangeToFull(range: { type: string; distance?: { amount: number; type: string } }): string {
    if (!range) return ""
    const { type, distance } = range
    if (type === "Special") return "Especial"
    if (type === "Touch") return "Toque"
    if (type === "Self") return "Si mesmo"
    if (type === "Sight") return "Vista"
    if (type === "Unarmed") return "Sem arma"
    if (type === "Ranged" && distance) return `${distance.amount} ${distance.type}`
    if (type === "Melee" && distance) return `${distance.amount} ${distance.type}`
    return type
  }

  static formatTime(timeArray: Array<{ number: number; unit: string }>): string {
    if (!timeArray || timeArray.length === 0) return ""
    return timeArray
      .map((t) => {
        const n = t.number
        const u = t.unit.toLocaleLowerCase("pt-BR")
        if (n === 1) return u
        return `${n} ${u}`
      })
      .join(", ")
  }

  static formatComponents(components: { v?: boolean; s?: boolean; m?: string }): string {
    const parts: string[] = []
    if (components.v) parts.push("V")
    if (components.s) parts.push("S")
    if (components.m) parts.push(`M (${components.m})`)
    return parts.join(", ")
  }

  static formatCR(cr: number | string): string {
    return String(cr)
  }

  static formatSize(size: string | string[]): string {
    const sizes = Array.isArray(size) ? size : [size]
    const pt: Record<string, string> = {
      T: "Pq", S: "P", M: "M", L: "G", H: "En", G: "Gg",
    }
    return sizes.map((s) => pt[s] || s).join(", ")
  }

  static formatAlignment(alignment: string[]): string {
    const pt: Record<string, string> = {
      LG: "LB", NG: "NB", CG: "CB",
      LN: "LM", NN: "NM", CN: "CM",
      LE: "LM", NE: "NM", CE: "CM", U: "ND",
    }
    return alignment.map((a) => pt[a] || a).join(", ")
  }

  static mutateForFilters_damageVulnResImmune_player(ent: BaseEntry & Record<string, unknown>): string[] {
    const out: string[] = []
    const forKey = (key: string, prefix: string) => {
      const val = ent[key]
      if (Array.isArray(val)) val.forEach((v) => out.push(`${prefix}${StrUtil.uppercaseFirst(v)}`))
      else if (val) out.push(`${prefix}${StrUtil.uppercaseFirst(String(val))}`)
    }
    forKey("damageVulnerabilities", "Vuln.")
    forKey("damageResistances", "Res.")
    forKey("damageImmunities", "Imm.")
    return out
  }
}
