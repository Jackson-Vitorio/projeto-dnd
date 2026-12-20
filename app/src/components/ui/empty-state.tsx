import { ComponentType } from 'react'
import { cn } from '@/utils/cn'

interface EmptyStateProps {
  title: string
  subtitle?: string
  icon?: ComponentType<{ className?: string }>
  action?: { label: string; onClick: () => void }
  className?: string
}

export function EmptyState({
  title,
  subtitle,
  icon: Icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-muted', className)}>
      {Icon && <Icon className="w-12 h-12 text-muted/50 mb-4" aria-hidden="true" />}
      <h3 className="text-lg font-medium text-fg">{title}</h3>
      {subtitle && <p className="mt-2 text-sm">{subtitle}</p>}
      {action && (
        <button
          key="action"
          onClick={action.onClick}
          className="mt-6 inline-flex items-center gap-2 rounded-md border border-white/10 px-4 py-2 text-sm font-medium text-fg hover:bg-white/5 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
