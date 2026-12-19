/**
 * Renderizador recursivo de "entries" do formato 5etools.
 * Uma entry pode ser: string | número | objeto (entries, list, table, inset, quote, ...) | array.
 * Regra de ouro: NUNCA lançar exceção. Tipo desconhecido vira texto puro.
 */
import { type ReactNode } from 'react'
import { rollText, stripMarkupSafe, toPlainText, type EntryNode, type EntryObject } from '@/utils/entries'

const CHIP: Record<string, string> = {
  damage: 'border-blue-500/30 bg-blue-900/30 text-blue-300',
  hit: 'border-green-500/30 bg-green-900/30 text-green-300',
  save: 'border-purple-500/30 bg-purple-900/30 text-purple-300',
  dice: 'border-amber-500/30 bg-amber-900/30 text-amber-300',
}
const CHIP_SPLIT = /(\{@(?:damage|hit|save|dice) [^}]+\})/g
const CHIP_MATCH = /^\{@(damage|hit|save|dice) [^}]+\}$/

/** Texto com tags {@...}; destaca dano/acerto/teste/dado. Preserva espaços ao redor. */
export function InlineText({ text }: { text: unknown }): ReactNode {
  const source = typeof text === 'string' ? text : toPlainText(text as EntryNode)
  if (!source) return null

  return source.split(CHIP_SPLIT).map((chunk, index) => {
    if (!chunk) return null
    const lead = /^\s/.test(chunk) ? ' ' : ''
    const trail = /\s$/.test(chunk) ? ' ' : ''
    const match = CHIP_MATCH.exec(chunk)
    if (match) {
      return (
        <span key={index} className={`mx-0.5 inline-block rounded border px-1.5 py-0.5 font-mono text-xs ${CHIP[match[1]]}`}>
          {stripMarkupSafe(chunk)}
        </span>
      )
    }
    return <span key={index}>{lead}{stripMarkupSafe(chunk)}{trail}</span>
  })
}

function Heading({ name }: { name?: unknown }) {
  const text = toPlainText(name as EntryNode)
  return text ? <h3 className="mb-1 font-semibold text-fg">{text}</h3> : null
}

function cellContent(cell: unknown): ReactNode {
  if (cell == null) return null
  if (typeof cell === 'string' || typeof cell === 'number') return <InlineText text={String(cell)} />
  const obj = cell as EntryObject
  if (obj.roll) return <InlineText text={rollText(obj.roll)} />
  return <InlineText text={toPlainText(cell as EntryNode)} />
}

function Table({ entry }: { entry: EntryObject }) {
  const rows = Array.isArray(entry.rows) ? entry.rows : []
  const labels = Array.isArray(entry.colLabels) ? entry.colLabels : []
  const caption = toPlainText(entry.caption as EntryNode)

  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full border-collapse text-left text-sm">
        {caption && <caption className="p-2 text-left font-semibold text-fg">{caption}</caption>}
        {labels.length > 0 && (
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wider">
              {labels.map((label, i) => <th key={i} className="p-2 font-semibold"><InlineText text={label} /></th>)}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-white/5">
          {rows.map((row, r) => {
            const cells: unknown[] = Array.isArray(row) ? row : Array.isArray((row as EntryObject)?.row) ? (row as EntryObject).row as unknown[] : [row]
            return <tr key={r}>{cells.map((cell, c) => <td key={c} className="p-2 align-top">{cellContent(cell)}</td>)}</tr>
          })}
        </tbody>
      </table>
    </div>
  )
}

function ListBlock({ entry, depth }: { entry: EntryObject; depth: number }) {
  const items = Array.isArray(entry.items) ? entry.items : []
  const ordered = entry.style === 'list-decimal' || entry.style === 'list-upper-alpha'

  const content = items.map((item, index) => {
    if (item == null) return null
    if (typeof item === 'string' || typeof item === 'number') return <li key={index}><InlineText text={String(item)} /></li>
    const it = item as EntryObject
    const body = it.entry ?? it.entries
    return (
      <li key={index}>
        {it.name != null && <span className="font-semibold text-fg">{toPlainText(it.name)}{body != null ? '. ' : ''}</span>}
        {typeof body === 'string' ? <InlineText text={body} /> : body != null ? <Entry entry={body} depth={depth + 1} /> : it.name == null ? <InlineText text={toPlainText(it)} /> : null}
      </li>
    )
  })

  return ordered
    ? <ol className="list-decimal space-y-1 pl-6">{content}</ol>
    : <ul className="list-disc space-y-1 pl-6">{content}</ul>
}

const warned = new Set<string>()

export function Entry({ entry, depth = 0 }: { entry: EntryNode; depth?: number }): ReactNode {
  if (entry == null || entry === '') return null
  if (typeof entry === 'string' || typeof entry === 'number') {
    return <p className="whitespace-pre-line leading-7"><InlineText text={String(entry)} /></p>
  }
  if (Array.isArray(entry)) {
    return <>{entry.map((child, index) => <Entry key={index} entry={child} depth={depth + 1} />)}</>
  }
  if (typeof entry !== 'object') return null
  if (depth > 12) return <p className="leading-7"><InlineText text={toPlainText(entry)} /></p>

  const obj = entry as EntryObject
  const type = typeof obj.type === 'string' ? obj.type : ''

  switch (type) {
    case 'list':
      return <div className="space-y-1"><Heading name={obj.name} /><ListBlock entry={obj} depth={depth} /></div>
    case 'table':
      return <Table entry={obj} />
    case 'quote':
      return (
        <blockquote className="border-l-2 border-white/20 pl-4 italic">
          <Entry entry={obj.entries} depth={depth + 1} />
          {obj.by != null && <footer className="mt-1 text-sm not-italic">— {toPlainText(obj.by)}</footer>}
        </blockquote>
      )
    case 'inset':
    case 'insetReadaloud':
      return (
        <aside className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-4">
          <Heading name={obj.name} />
          <Entry entry={obj.entries ?? obj.contents ?? obj.entry} depth={depth + 1} />
        </aside>
      )
    case 'abilityDc':
    case 'abilityAttackMod':
    case 'bonus':
    case 'bonusSpeed':
    case 'heal':
      return <p className="leading-7"><span className="font-semibold text-fg">{toPlainText(obj.name)}</span> <InlineText text={toPlainText(obj)} /></p>
    case 'image':
    case 'gallery': {
      const caption = toPlainText((obj.title ?? obj.caption ?? obj.name ?? '') as EntryNode)
      return caption ? <p className="text-sm italic">{caption}</p> : null
    }
    case 'link':
    case 'inline':
    case 'inlineBlock':
      return <p className="leading-7"><InlineText text={toPlainText(obj)} /></p>
    default:
      break
  }

  // entries / section / item / itemSub / itemSpell / (sem type) / tipos desconhecidos
  const children = obj.entries ?? obj.entry ?? obj.items ?? obj.contents ?? obj.text
  if (children != null) {
    if (type && !['entries', 'section', 'item', 'itemSub', 'itemSpell', 'variant', 'variantInner', 'variantSub', 'optfeature'].includes(type) && !warned.has(type)) {
      warned.add(type)
      console.warn(`[EntryRenderer] tipo de entry não mapeado: "${type}" (renderizado como texto)`)
    }
    return (
      <section className="space-y-2">
        <Heading name={obj.name} />
        <Entry entry={children as EntryNode} depth={depth + 1} />
      </section>
    )
  }

  const plain = toPlainText(obj)
  return plain ? <p className="leading-7"><InlineText text={plain} /></p> : null
}

/** Lista de entries dentro de um container com espaçamento. */
export function EntryRenderer({ entries, className = 'space-y-3' }: { entries: EntryNode; className?: string }) {
  if (entries == null) return null
  return <div className={className}><Entry entry={entries} /></div>
}
