import { createContext, useContext } from "react"
import { calcMod, calcProfBonus, CLASS_SAVES, SKILL_KEY_TO_PT } from "@/data/characters/constants"
import { armorClass, hitPoints, hasBonus, hpBonus, maxHp, raceSkills, totalScore } from "@/data/characters/compendium"
import { resolveField, type Any } from "./calc"

export interface EditSpec {
  field: string
  label: string
  kind: "number" | "skill" | "hp"
  /** Valor calculado automaticamente (sem edição manual). */
  computed: number
  /** Só para perícias. */
  skill?: { name: string; abil: string }
}

export interface Sheet {
  char: Any
  update: (patch: Any) => void
  cls: Any | null
  level: number
  prof: number
  score: (a: string) => number
  mod: (a: string) => number
  saves: string[]
  saveBonus: (a: string) => number
  skillKey: (name: string) => string
  isProf: (name: string) => boolean
  isExpert: (name: string) => boolean
  skillBonusWith: (abil: string, prof: boolean, expert: boolean) => number
  skillBonus: (s: { name: string; abil: string }) => number
  ac: number
  acComputed: number
  init: number
  hp: number
  hpMax: number
  hpMaxComputed: number
  field: (field: string, computed: number | string) => { value: number | string; edited: boolean }
  openEdit: (spec: EditSpec) => void
  openLevel: (to: number) => void
}

export const SheetContext = createContext<Sheet | null>(null)
export function useSheet(): Sheet {
  const v = useContext(SheetContext)
  if (!v) throw new Error("useSheet precisa de <SheetContext.Provider>")
  return v
}

const PT_TO_KEY: Record<string, string> = Object.fromEntries(Object.entries(SKILL_KEY_TO_PT).map(([k, v]) => [v, k]))

export function buildSheet(char: Any, update: (patch: Any) => void, cls: Any | null, openEdit: (s: EditSpec) => void, openLevel: (to: number) => void, bgSkills: string[] = []): Sheet {
  const level = char.level || 1
  const prof = calcProfBonus(level)
  const score = (a: string) => totalScore(char, a)
  const mod = (a: string) => Number(calcMod(score(a)))
  const saves: string[] = (CLASS_SAVES as Record<string, string[]>)[char.className] || []
  // Fixas de raça/antecedente entram mesmo em fichas criadas antes.
  const profList: string[] = [...(char.proficiencies || []), ...raceSkills(char.race), ...bgSkills]
  const expList: string[] = char.skillExpertise || []
  const skillKey = (name: string) => PT_TO_KEY[name] || name
  const inList = (list: string[], name: string) => list.some((p) => SKILL_KEY_TO_PT[p] === name || p === name)
  const isProf = (name: string) => inList(profList, name)
  const isExpert = (name: string) => inList(expList, name)
  const skillBonusWith = (abil: string, p: boolean, e: boolean) => mod(abil) + (p ? prof : char.className === "Bard" && level >= 2 ? Math.floor(prof / 2) : 0) + (e ? prof : 0)
  const hpMaxComputed = hitPoints(char.className, level, score("con")) + hpBonus(char, level)
  const hpMax = maxHp(char)
  const hp = Math.min(Number(char.hp?.current ?? hpMax), hpMax)
  const ac = armorClass(char)
  const acField = resolveField(char.manualEdits, "ac", ac)
  return {
    char, update, cls, level, prof, score, mod, saves,
    saveBonus: (a) => mod(a) + (saves.includes(a) ? prof : 0),
    skillKey, isProf, isExpert, skillBonusWith,
    skillBonus: (s) => skillBonusWith(s.abil, isProf(s.name), isExpert(s.name)),
    ac: Number(acField.value) || ac,
    acComputed: ac,
    init: mod("dex") + (hasBonus(char, "alert14") ? 5 : 0) + (hasBonus(char, "alert24") ? prof : 0)
      // Pau pra Toda Obra não soma com o Alerta 2024, que já dá proficiência.
      + (char.className === "Bard" && level >= 2 && !hasBonus(char, "alert24") ? Math.floor(prof / 2) : 0),
    hp, hpMax, hpMaxComputed,
    field: (field, computed) => resolveField(char.manualEdits, field, computed),
    openEdit, openLevel,
  }
}
