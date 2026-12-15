import { cn } from '@/utils/cn'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'ghost' | 'success' | 'danger' | 'warning'
  children?: React.ReactNode
}

export function Badge({ className, variant = 'ghost', children, ...props }: BadgeProps) {
  const variants = {
    primary: 'bg-accent text-white',
    ghost: 'bg-white/10 border border-white/10 text-muted',
    success: 'bg-green-900/20 border border-green-500/30 text-green-400',
    danger: 'bg-red-900/20 border border-red-500/30 text-red-400',
    warning: 'bg-amber-900/20 border border-amber-500/30 text-amber-400',
  }
  return (
    <span className={cn('badge', variants[variant], className)} {...props}>
      {children}
    </span>
  )
}
