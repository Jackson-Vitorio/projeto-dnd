import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

interface LoadingProps {
  message?: string
  className?: string
}

export function Loading({ message = 'Carregando…', className }: LoadingProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 text-muted', className)}>
      <Loader2 className="w-8 h-8 animate-spin text-accent" aria-label="Carregando" />
      <p className="text-sm">{message}</p>
    </div>
  )
}
