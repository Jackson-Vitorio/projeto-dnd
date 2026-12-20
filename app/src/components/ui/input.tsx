import { cn } from '@/utils/cn'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export function Input({
  className,
  label,
  error,
  helperText,
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-fg/80">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'flex h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-fg placeholder:text-muted',
          'focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500/50 focus:ring-red-500/50',
          className
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error || helperText ? `${inputId}-message` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-message`} className="text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={`${inputId}-message`} className="text-xs text-muted">
          {helperText}
        </p>
      )}
    </div>
  )
}

export function Textarea({
  className,
  label,
  error,
  helperText,
  id,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
  helperText?: string
}) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-fg/80">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={cn(
          'flex w-full rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-fg placeholder:text-muted',
          'focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-red-500/50 focus:ring-red-500/50',
          className
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error || helperText ? `${inputId}-message` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-message`} className="text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={`${inputId}-message`} className="text-xs text-muted">
          {helperText}
        </p>
      )}
    </div>
  )
}
