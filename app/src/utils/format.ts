/**
 * Utilitários de formatação para dados D&D
 */

import { toPlainText } from '@/utils/entries'
import { formatAlignmentValue, formatCRValue, formatSizeValue } from '@/utils/monster'

export function formatNumber(n: number | string): string {
  return Number(n).toLocaleString('pt-BR')
}

export function formatLevel(level: number): string {
  return `${level}º nível`
}

export function formatCR(cr: unknown): string {
  return formatCRValue(cr)
}

export function formatSize(size: unknown): string {
  return formatSizeValue(size)
}

export function formatAlignment(alignment: unknown): string {
  return formatAlignmentValue(alignment)
}

export function truncate(text: string, max = 120): string {
  if (!text) return ''
  return text.length > max ? text.slice(0, max).trim() + '…' : text
}

/**
 * Converte QUALQUER valor de entrada do 5etools em texto puro.
 * Aceita string, número, objeto (list/table/entries/...), array, null/undefined.
 * Nunca lança exceção (entradas do 5etools nem sempre são strings).
 */
export function stripMarkup(value: unknown): string {
  try {
    return toPlainText(value as Parameters<typeof toPlainText>[0])
  } catch {
    return ''
  }
}

export function formatSource(source: string): string {
  const pt: Record<string, string> = {
    PHB: 'PHB',
    DMG: 'DMG',
    MM: 'MM',
    XGE: 'Xanathar',
    TCE: 'Tasha',
    MToF: 'Volo',
    VRGtR: 'Guia de Ravnica',
    EGtW: 'Guia de Éberron',
    SCAG: 'Guia da Espada',
    GoS: 'Salto de Ghosts',
    AI: 'Aventuras de Icewind Dale',
    WD: 'Descida de Avernus',
    ERftLW: 'Eberron: Rising',
    MTF: 'Monstros do Multiverso',
  }
  return pt[source] || source
}

export function formatSpellSchool(school: string): string {
  const pt: Record<string, string> = {
    A: 'Abu', C: 'Con', D: 'Div', E: 'Enc', V: 'Evo', I: 'Ilu', N: 'Nec', T: 'Tra'
  }
  return pt[school] || school
}

export function formatTime(time: { number: number; unit: string }[]): string {
  const unitPt: Record<string, string> = {
    action: 'ação', bonus: 'ação bônus', reaction: 'reação',
    minute: 'minuto', hour: 'hora', special: 'especial'
  }
  return time.map((t) => `${t.number} ${unitPt[t.unit] || t.unit}`).join(', ')
}

export function formatComponents(components: { v?: boolean; s?: boolean; m?: boolean; material?: string }): string {
  const parts: string[] = []
  if (components.v) parts.push('V')
  if (components.s) parts.push('S')
  if (components.m) parts.push('M' + (components.material ? ` (${components.material})` : ''))
  return parts.join(', ') || '—'
}

export function formatDuration(duration: { type: string; amount?: number; condition?: string }[]): string {
  return duration.map((d) => `${d.type}${d.amount ? ` (${d.amount})` : ''}${d.condition ? ` - ${d.condition}` : ''}`).join(', ')
}

export function formatRange(range: { type: string; distance?: { type: string; amount: number } }): string {
  if (range.type === 'self') return 'Pessoal'
  if (range.type === 'touch') return 'Toque'
  if (range.distance) return `${range.distance.amount} ${range.distance.type === 'feet' ? 'pés' : range.distance.type}`
  return range.type
}

export function formatMonsterAc(ac: { ac: number; from?: string[] }[]): string {
  return ac.map((a) => `${a.ac}${a.from?.length ? ` (${a.from.join(', ')})` : ''}`).join(', ')
}

export function formatMonsterHp(hp: { average?: number; formula?: string; special?: string }): string {
  if (hp.special) return hp.special
  if (hp.average && hp.formula) return `${hp.average} (${hp.formula})`
  if (hp.formula) return hp.formula
  return '—'
}

export function formatSpeed(speed: { walk?: number; fly?: number; swim?: number; climb?: number; burrow?: number }): string {
  const parts: string[] = []
  if (speed.walk) parts.push(`${speed.walk} ft.`)
  if (speed.fly) parts.push(`voo ${speed.fly} ft.`)
  if (speed.swim) parts.push(`nado ${speed.swim} ft.`)
  if (speed.climb) parts.push(`escalada ${speed.climb} ft.`)
  if (speed.burrow) parts.push(`escavação ${speed.burrow} ft.`)
  return parts.join(', ') || '—'
}
