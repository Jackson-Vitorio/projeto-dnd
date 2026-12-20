import React from 'react'
import { cn } from '@/utils/cn'
import { Loader2 } from 'lucide-react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  children?: React.ReactNode
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-accent text-white hover:bg-blue-600 focus:ring-2 focus:ring-accent/50',
    ghost: 'bg-transparent text-fg hover:bg-white/5 focus:ring-2 focus:ring-white/10',
    outline: 'border border-white/10 text-fg hover:bg-white/5 hover:border-accent hover:text-accent focus:ring-2 focus:ring-accent/50',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-2 focus:ring-red-500/50',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  }

  return (
    <button
      className={cn('btn inline-flex items-center justify-center gap-2', variants[variant], sizes[size], className, 'rounded-md font-medium transition-all disabled:opacity-50 disabled:pointer-events-none')}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-label="Carregando" />}
      {children}
    </button>
  )
}
