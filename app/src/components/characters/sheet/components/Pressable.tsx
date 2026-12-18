import { useEffect, useState, type ReactNode } from "react"

const LONG_PRESS_MS = 700

interface PressableProps {
  children: ReactNode
  onTap?: () => void
  onLongPress?: () => void
  className?: string
}

export function Pressable({ children, onTap, onLongPress, className }: PressableProps) {
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [longFired, setLongFired] = useState(false)

  useEffect(() => {
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [timer])

  const begin = () => {
    setLongFired(false)
    setTimer(setTimeout(() => { setTimer(null); setLongFired(true); onLongPress?.() }, LONG_PRESS_MS))
  }
  const end = () => {
    if (timer) {
      clearTimeout(timer)
      setTimer(null)
      if (!longFired) onTap?.()
    }
  }
  return (
    <div className={className} onPointerDown={begin} onPointerUp={end} onPointerLeave={end} onPointerCancel={end}>
      {children}
    </div>
  )
}