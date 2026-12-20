import { cn } from '@/utils/cn'

interface SectionProps {
  children?: React.ReactNode
  className?: string
}

export function Section({ children, className }: SectionProps) {
  return (
    <section className={cn('space-y-6', className)}>{children}</section>
  )
}

interface SectionHeaderProps {
  title: string
  subtitle?: string
  className?: string
}

export function SectionHeader({ title, subtitle, className }: SectionHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-1', className)}>
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </header>
  )
}
