import type { ReactNode } from "react"
import { Pressable } from "./Pressable"

interface StatProps {
  label: string
  value: ReactNode
  editable?: boolean
  onTap?: () => void
  onLongPress?: () => void
  edited?: boolean
}

export function Stat({ label, value, editable = false, onTap, onLongPress, edited }: StatProps) {
  return (
    <Pressable onTap={onTap} onLongPress={editable ? onLongPress : undefined}
      className={`p-3 border border-white/10 rounded-lg bg-white/5 text-center flex flex-col items-center gap-1 cursor-pointer`}>
      <div className="text-xs text-muted">{label}</div>
      <div className={`font-mono font-bold ${edited ? 'text-accent' : 'text-fg'}`}>{value}</div>
    </Pressable>
  )
}