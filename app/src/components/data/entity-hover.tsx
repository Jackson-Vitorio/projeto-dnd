/**
 * Sistema de hover/tooltip baseado no 5etools antigo (Renderer.hover)
 * Pré-visualização de entradas ao passar o mouse
 */

import { useCallback, useRef, useState } from "react"
import { stripMarkup } from "@/utils/render-markup"
import type { BaseEntry } from "@/types"

interface HoverContent {
  title: string
  content: React.ReactNode
  position: { x: number; y: number }
  isPermanent?: boolean
}

export function useEntityHover() {
  const [hover, setHover] = useState<HoverContent | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showHover = useCallback((title: string, content: React.ReactNode, x: number, y: number) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setHover({ title, content, position: { x, y } })
  }, [])

  const hideHover = useCallback(() => {
    timerRef.current = setTimeout(() => setHover(null), 150)
  }, [])

  const clearHover = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setHover(null)
  }, [])

  const getPreviewContent = useCallback((entry: BaseEntry & { entries?: string[] }) => {
    const preview = entry.entries?.[0] || ""
    return stripMarkup(preview)
  }, [])

  return { hover, showHover, hideHover, clearHover, getPreviewContent }
}
