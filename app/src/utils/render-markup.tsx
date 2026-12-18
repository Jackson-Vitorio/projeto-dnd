/**
 * Renderização de markup de entries baseado no 5etools antigo
 * Suporte a {@damage}, {@hit}, {@save}, {@dice}, links, itálico, negrito, etc.
 */

import { type ReactNode } from "react"

export function renderMarkup(text: string): ReactNode {
  if (!text) return null

  const chunks = text.split(/(\{@[^}]+\})/g)
  return chunks.map((chunk, index) => {
    if (!chunk) return null
    const match = /^\{@(\w+)([^}]*)\}$/.exec(chunk)
    if (!match) {
      return <span key={index} className="entry-text">{renderInlineMarkup(chunk)}</span>
    }

    const [, cmd, args] = match
    switch (cmd) {
      case "damage": {
        const parts = args.split(" ")
        const dice = parts[0] || ""
        const type = parts.slice(1).join(" ")
        return (
          <span key={index} className="entry-damage">
            <span className="entry-damage-dice">{dice}</span>{" "}
            <span className="entry-damage-type">{type}</span>
          </span>
        )
      }
      case "hit": {
        const parts = args.split(" ")
        const value = parts[0] || ""
        return (
          <span key={index} className="entry-hit">
            <span className="entry-hit-value">{value}</span>
          </span>
        )
      }
      case "save": {
        const parts = args.split(" ")
        const ability = parts[0] || ""
        return (
          <span key={index} className="entry-save">
            <span className="entry-save-ability">{ability}</span>
          </span>
        )
      }
      case "dice": {
        const parts = args.split(" ")
        const value = parts[0] || ""
        return <span key={index} className="entry-dice">{value}</span>
      }
      case "d20": {
        return <span key={index} className="entry-d20">d20</span>
      }
      case "spell": {
        return <span key={index} className="entry-link spell-link">{args.trim()}</span>
      }
      case "item": {
        return <span key={index} className="entry-link item-link">{args.trim()}</span>
      }
      case "condition": {
        return <span key={index} className="entry-link condition-link">{args.trim()}</span>
      }
      case "ability": {
        return <span key={index} className="entry-link ability-link">{args.trim()}</span>
      }
      case "skill": {
        return <span key={index} className="entry-link skill-link">{args.trim()}</span>
      }
      default:
        return <span key={index} className="entry-text">{renderInlineMarkup(chunk)}</span>
    }
  })
}

function renderInlineMarkup(text: string): ReactNode {
  if (!text) return null

  const processed = text
    .replace(/\{i\}(.*?)\{\/i\}/gs, "<i>$1</i>")
    .replace(/\{b\}(.*?)\{\/b\}/gs, "<b>$1</b>")
    .replace(/\{u\}(.*?)\{\/u\}/gs, "<u>$1</u>")

  return <span dangerouslySetInnerHTML={{ __html: processed }} />
}

export function stripMarkup(text: string): string {
  if (!text) return ""
  return text
    .replace(/\{@(?:damage|hit|save|dice|d20|spell|item|condition|ability|skill|link) ([^}|]+)(?:\|[^}]*)?\}/g, "$1")
    .replace(/\{@\w+ ([^}|]+)(?:\|[^}]*)?\}/g, "$1")
    .replace(/\{[#iub][^}]*\}/g, "")
    .replace(/\{[/#iub]}/g, "")
    .replace(/\s+/g, " ")
    .trim()
}
