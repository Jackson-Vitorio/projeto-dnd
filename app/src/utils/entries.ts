export interface EntryObject {
  type?: string
  name?: string
  entry?: EntryNode
  entries?: EntryNode[]
  items?: EntryNode[]
  rows?: any[]
  row?: EntryNode
  caption?: string | EntryNode
  colLabels?: string[]
  colStyles?: string[]
  style?: string
  by?: string
  text?: string
  contents?: EntryNode[]
  bonus?: string
  bonusSpeed?: string
  heal?: string
  [key: string]: any
}

export type EntryNode = string | number | EntryObject | EntryNode[] | null | undefined

const TAG_RE = /\{@([\w]+)([^}]*)\}/g
const INLINE_OPEN_RE = /\{([#iub])\}/g
const INLINE_CLOSE_RE = /\{[\/#iub]\}/g

export function stripMarkupSafe(value: unknown): string {
  if (value == null) return ""
  if (typeof value === "number") return String(value)
  if (typeof value !== "string") {
    const obj = value as EntryObject
    if (obj.entry != null) return stripMarkupSafe(obj.entry)
    if (obj.text != null) return stripMarkupSafe(obj.text)
    if (obj.name != null) return stripMarkupSafe(obj.name)
    if (obj.contents != null) return stripMarkupSafe(obj.contents)
    if (obj.entries != null) return stripMarkupSafe(obj.entries)
    if (obj.items != null) return stripMarkupSafe(obj.items)
    return ""
  }

  let out = value
  for (let i = 0; i < 3; i++) {
    out = out.replace(TAG_RE, (_m, tag: string, body: string) => {
      const pipeIdx = body.indexOf("|")
      const parts = pipeIdx >= 0 ? body.split("|") : [body]
      const first = parts[0] || ""
      const second = parts[1] || ""
      const third = parts[2] || ""
      switch (tag) {
        case "h": return "Acerto: "
        case "dc": return `CD ${first}`
        case "hit": return `+${first}`
        case "atk": return ""
        case "atkr": return ""
        case "damage": return `${first} ${second}`.trim()
        case "dice": return first
        case "d20": return "d20"
        case "save": return first
        case "spell": return first || second
        case "item": return first || second
        case "condition": return first || second
        case "ability": return first || second
        case "skill": return first || second
        case "link": return first || second
        case "creature": return first || second
        case "race": return first || second
        case "classFeature": return first || second
        case "subclass": return first || second
        case "feat": return first || second
        case "background": return first || second
        case "book": return first || second
        case "adventure": return first || second
        case "deity": return first || second
        case "language": return first || second
        case "sense": return first || second
        case "object": return first || second
        case "tip": return first || second
        case "note": return first || second
        case "b": return third || first || second
        case "i": return third || first || second
        case "u": return third || first || second
        case "s": return third || first || second
        case "bold": return third || first || second
        case "italic": return third || first || second
        case "underline": return third || first || second
        default: return third || first || second
      }
    })
    out = out.replace(INLINE_OPEN_RE, "")
      .replace(INLINE_CLOSE_RE, "")
      .replace(/\s+/g, " ")
      .trim()
  }
  return out
}


/** Texto de uma rolagem de célula de tabela: {min,max} ou {exact}. */
export function rollText(roll: unknown): string {
  if (roll == null) return ""
  if (typeof roll === "string" || typeof roll === "number") return String(roll)
  const r = roll as { min?: number; max?: number; exact?: number }
  if (r.exact != null) return String(r.exact)
  if (r.min != null && r.max != null) return r.min === r.max ? String(r.min) : `${r.min}–${r.max}`
  if (r.min != null) return `${r.min}+`
  if (r.max != null) return `até ${r.max}`
  return ""
}

export function toPlainText(entry: EntryNode, depth = 0): string {
  if (entry == null) return ""
  if (typeof entry === "string" || typeof entry === "number") {
    return stripMarkupSafe(entry)
  }
  if (depth > 25) return ""
  if (Array.isArray(entry)) {
    return entry.map((e) => toPlainText(e, depth + 1)).filter(Boolean).join("\n")
  }
  if (typeof entry !== "object") return ""

  const obj = entry as EntryObject

  if (obj.roll) {
    const text = rollText(obj.roll)
    const rest = obj.entry != null ? toPlainText(obj.entry, depth + 1) : ""
    return [text, rest].filter(Boolean).join(" ")
  }

  if (obj.type === "table") {
    const parts: string[] = []
    if (obj.caption != null) parts.push(toPlainText(obj.caption))
    if (obj.colLabels && obj.colLabels.length) parts.push(obj.colLabels.join(" | "))
    if (Array.isArray(obj.rows)) {
      for (const row of obj.rows) {
        if (Array.isArray(row)) {
          parts.push(row.map(toPlainText).join(" — "))
        } else if (row && typeof row === "object") {
          parts.push(toPlainText(row.row ?? row.entries ?? row.text ?? row))
        } else {
          parts.push(toPlainText(row))
        }
      }
    }
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "list") {
    const parts: string[] = []
    if (obj.name) parts.push(toPlainText(obj.name))
    if (Array.isArray(obj.items)) {
      for (const item of obj.items) {
        if (item && typeof item === "object") {
          const it = item as EntryObject
          if (it.name) parts.push(`${toPlainText(it.name)}: ${toPlainText(it.entry ?? it.entries ?? it.items)}`)
          else parts.push(toPlainText(it.entry ?? it.entries ?? it.items ?? it))
        } else {
          parts.push(toPlainText(item))
        }
      }
    }
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "inset" || obj.type === "insetReadaloud") {
    const parts: string[] = []
    if (obj.name) parts.push(toPlainText(obj.name))
    if (obj.contents) parts.push(toPlainText(obj.contents))
    if (obj.entries) parts.push(toPlainText(obj.entries))
    if (obj.text) parts.push(toPlainText(obj.text))
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "quote") {
    const parts: string[] = []
    if (obj.by) parts.push(`— ${toPlainText(obj.by)}`)
    if (obj.entries) parts.push(toPlainText(obj.entries))
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "section") {
    const parts: string[] = []
    if (obj.name) parts.push(toPlainText(obj.name))
    if (obj.entries) parts.push(toPlainText(obj.entries))
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "item") {
    const parts: string[] = []
    if (obj.name) parts.push(toPlainText(obj.name))
    if (obj.entry) parts.push(toPlainText(obj.entry))
    if (obj.entries) parts.push(toPlainText(obj.entries))
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "abilityDc" || obj.type === "abilityAttackMod" || obj.type === "bonus" || obj.type === "bonusSpeed" || obj.type === "heal") {
    const parts: string[] = []
    if (obj.name) parts.push(toPlainText(obj.name))
    if (obj.bonus) parts.push(toPlainText(obj.bonus))
    if (obj.bonusSpeed) parts.push(toPlainText(obj.bonusSpeed))
    if (obj.heal) parts.push(toPlainText(obj.heal))
    if (obj.dc) parts.push(toPlainText(obj.dc))
    if (obj.entries) parts.push(toPlainText(obj.entries))
    return parts.filter(Boolean).join("\n")
  }

  if (obj.type === "inline" || obj.type === "inlineBlock") {
    return toPlainText(obj.entries ?? obj.items ?? obj.entry ?? obj.text)
  }

  if (obj.type === "image" || obj.type === "link" || obj.type === "gallery") {
    return toPlainText(obj.name ?? obj.alt ?? obj.caption ?? obj.src ?? obj.url ?? "")
  }

  if (obj.entries || obj.items || obj.entry || obj.text || obj.contents) {
    return toPlainText(obj.entries ?? obj.items ?? obj.entry ?? obj.text ?? obj.contents)
  }

  if (obj.name != null) return stripMarkupSafe(obj.name)
  return ""
}
