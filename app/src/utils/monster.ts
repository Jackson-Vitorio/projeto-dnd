/**
 * Formatadores seguros para campos de monstros do 5etools.
 * No 5etools esses campos NÃO são sempre strings:
 *  - type: "humanoid" | { type: "undead", tags: ["wizard"] } | { type: { choose: [...] } }
 *  - cr: "1/2" | { cr: "5", lair: "6" }
 *  - alignment: ["L","G"] | [{ alignment: ["N","G"], chance: 50 }] | [{ special: "..." }]
 *  - size: ["M"] | ["S","M"] (e pode faltar em monstros com _copy)
 */
import { stripMarkupSafe } from '@/utils/entries'

const SIZES: Record<string, string> = { F: 'Mínimo', D: 'Diminuto', T: 'Miúdo', S: 'Pequeno', M: 'Médio', L: 'Grande', H: 'Enorme', G: 'Imenso', C: 'Colossal', V: 'Variável' }
const ORDER: Record<string, string> = { L: 'Leal', N: 'Neutro', C: 'Caótico' }
const MORAL: Record<string, string> = { G: 'Bom', N: 'Neutro', E: 'Mau' }
const SPECIAL: Record<string, string> = {
  A: 'Qualquer alinhamento', U: 'Sem alinhamento', NX: 'Neutro', NY: 'Neutro',
  X: 'Qualquer (ordem)', Y: 'Qualquer (moral)',
}

function str(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return stripMarkupSafe(value)
  return ''
}

export function formatMonsterType(type: unknown): string {
  if (type == null) return '—'
  if (typeof type === 'string') return type
  if (typeof type !== 'object') return String(type)

  const t = type as { type?: unknown; tags?: unknown[]; sidekickType?: string }
  let base = ''
  if (typeof t.type === 'string') base = t.type
  else if (t.type && typeof t.type === 'object' && Array.isArray((t.type as { choose?: unknown[] }).choose)) {
    base = ((t.type as { choose: unknown[] }).choose).map(str).filter(Boolean).join(' ou ')
  }

  const tags = (Array.isArray(t.tags) ? t.tags : [])
    .map((tag) => {
      if (typeof tag === 'string') return tag
      if (tag && typeof tag === 'object') {
        const { tag: name, prefix } = tag as { tag?: string; prefix?: string }
        return [prefix, name].filter(Boolean).join(' ')
      }
      return ''
    })
    .filter(Boolean)

  if (!base) return tags.join(', ') || '—'
  return tags.length ? `${base} (${tags.join(', ')})` : base
}

export function formatCRValue(cr: unknown): string {
  if (cr == null) return '—'
  if (typeof cr === 'string' || typeof cr === 'number') return String(cr)
  if (typeof cr === 'object') {
    const c = (cr as { cr?: unknown }).cr
    if (typeof c === 'string' || typeof c === 'number') return String(c)
  }
  return '—'
}

export function formatSizeValue(size: unknown): string {
  const list = Array.isArray(size) ? size : size == null ? [] : [size]
  return list.map((s) => (typeof s === 'string' ? SIZES[s] || s : '')).filter(Boolean).join(' ou ') || '—'
}

function alignmentWords(codes: string[]): string {
  const [first, second] = codes
  if (codes.length === 2 && ORDER[first] && MORAL[second]) {
    return first === 'N' && second === 'N' ? 'Neutro' : `${ORDER[first]} e ${MORAL[second]}`
  }
  if (codes.length === 1) {
    return SPECIAL[first] || ORDER[first] || MORAL[first] || first
  }
  return codes.map((c) => SPECIAL[c] || ORDER[c] || MORAL[c] || c).join(' / ')
}

export function formatAlignmentValue(alignment: unknown): string {
  if (alignment == null) return ''
  if (typeof alignment === 'string') return alignment
  if (!Array.isArray(alignment)) return ''

  // Lista de códigos simples: ["L","G"]
  if (alignment.every((a) => typeof a === 'string')) return alignmentWords(alignment as string[])

  // Lista de objetos / mistura: [{ alignment: [...], chance }, { special: '...' }]
  return alignment
    .map((a) => {
      if (typeof a === 'string') return SPECIAL[a] || a
      if (a && typeof a === 'object') {
        const o = a as { alignment?: unknown; special?: unknown; chance?: number; note?: unknown }
        const text = o.special != null ? str(o.special) : formatAlignmentValue(o.alignment)
        const chance = o.chance != null ? ` (${o.chance}%)` : ''
        const note = o.note != null ? ` ${str(o.note)}` : ''
        return `${text}${chance}${note}`.trim()
      }
      return ''
    })
    .filter(Boolean)
    .join(', ')
}
