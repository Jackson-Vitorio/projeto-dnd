import { useRef, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

export const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"
const LONG_PRESS_MS = 450

/** Toque curto vs. segurar. Sair do elemento ou o navegador cancelar (rolagem de tela) NÃO conta como toque. */
export function Pressable({ children, onTap, onLongPress, className }: { children: ReactNode; onTap?: () => void; onLongPress?: () => void; className?: string }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longFired = useRef(false)
  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null } }
  const begin = () => {
    longFired.current = false
    clear()
    timer.current = setTimeout(() => { timer.current = null; longFired.current = true; onLongPress?.() }, LONG_PRESS_MS)
  }
  const end = () => { const pending = timer.current !== null; clear(); if (pending && !longFired.current) onTap?.() }
  return (
    <div className={className} onPointerDown={begin} onPointerUp={end} onPointerLeave={clear} onPointerCancel={clear} onContextMenu={(e) => e.preventDefault()}>
      {children}
    </div>
  )
}

/** Valor exibível/editável. "edited" (cor de destaque) só quando o valor difere do calculado. */
export function Stat({ label, value, onTap, onLongPress, edited, hint, testId }: { label: string; value: ReactNode; onTap?: () => void; onLongPress?: () => void; edited?: boolean; hint?: string; testId?: string }) {
  return (
    <Pressable onTap={onTap} onLongPress={onLongPress} className="min-w-0 p-3 border border-white/10 rounded-lg bg-white/5 text-center flex flex-col items-center gap-1 cursor-pointer select-none">
      <div className="max-w-full break-words text-xs text-muted">{label}</div>
      <div data-testid={testId} data-edited={edited ? "true" : "false"} className={`font-mono font-bold ${edited ? "text-accent" : "text-fg"}`}>{value}</div>
      {hint && <div className="text-[10px] text-muted">{hint}</div>}
    </Pressable>
  )
}

/** Janela modal que nunca passa da tela (rola por dentro). */
export function Modal({ title, onClose, children, footer, wide = false }: { title?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={title} className={`flex max-h-[90dvh] w-full ${wide ? "max-w-2xl" : "max-w-md"} flex-col rounded-xl border border-white/10 bg-card`} onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="px-5 pt-5 text-lg font-bold text-fg">{title}</h2>}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <Button size="sm" variant="outline" onClick={onClick}>{children}</Button>
}
