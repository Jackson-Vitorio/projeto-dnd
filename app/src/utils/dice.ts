import { stripMarkup } from "@/utils/format"

export type RollMode = "normal" | "advantage" | "disadvantage"

export interface D20Roll {
  rolls: number[]
  natural: number
  mode: RollMode
  bonus: number
  total: number
  crit: boolean
  fumble: boolean
}

export interface DamageRoll {
  formula: string
  dice: number[][]
  flat: number
  total: number
  crit: boolean
}

type Rng = () => number
const d = (sides: number, rng: Rng) => Math.floor(rng() * sides) + 1

/** d20 com bônus. Vantagem/desvantagem rolam dois dados e usam o maior/menor. 20 natural = crítico, 1 natural = falha crítica. */
export function rollD20(bonus: number, mode: RollMode = "normal", rng: Rng = Math.random): D20Roll {
  const rolls = mode === "normal" ? [d(20, rng)] : [d(20, rng), d(20, rng)]
  const natural = mode === "advantage" ? Math.max(...rolls) : mode === "disadvantage" ? Math.min(...rolls) : rolls[0]
  const b = Number.isFinite(bonus) ? bonus : 0
  return { rolls, natural, mode, bonus: b, total: natural + b, crit: natural === 20, fumble: natural === 1 }
}

export interface ParsedDice { groups: { count: number; sides: number }[]; flat: number }

/** Lê "1d8", "2d6+3", "1d4 + 1", "{@dice 1d8}" ou apenas "1". Nunca lança. */
export function parseDice(formula: unknown): ParsedDice {
  const text = stripMarkup(formula).toLowerCase().replace(/\s+/g, "")
  const groups: { count: number; sides: number }[] = []
  let flat = 0
  const re = /([+-]?)(\d+)d(\d+)|([+-]?)(\d+)(?!d)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m[2] !== undefined) {
      const sign = m[1] === "-" ? -1 : 1
      groups.push({ count: Math.min(100, Number(m[2])) * sign, sides: Math.max(1, Number(m[3])) })
    } else {
      flat += (m[4] === "-" ? -1 : 1) * Number(m[5])
    }
  }
  return { groups, flat }
}

/** Dano: dobra a QUANTIDADE de dados em crítico (o modificador não dobra). */
export function rollDamage(formula: unknown, extraFlat = 0, crit = false, rng: Rng = Math.random): DamageRoll {
  const { groups, flat } = parseDice(formula)
  const dice = groups.map((g) => {
    const sign = g.count < 0 ? -1 : 1
    const count = Math.abs(g.count) * (crit ? 2 : 1)
    return Array.from({ length: count }, () => sign * d(g.sides, rng))
  })
  const flatTotal = flat + (Number.isFinite(extraFlat) ? extraFlat : 0)
  const total = dice.flat().reduce((a, b) => a + b, 0) + flatTotal
  return { formula: stripMarkup(formula), dice, flat: flatTotal, total: Math.max(0, total), crit }
}
