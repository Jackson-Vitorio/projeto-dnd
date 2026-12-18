"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/utils/cn"

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  className?: string
  disabled?: boolean
  placeholder?: string
}

export function Select({
  value,
  onChange,
  options,
  className,
  disabled,
  placeholder,
}: SelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={cn(
        "flex h-9 w-full items-center rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-fg placeholder:text-muted",
        "focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%23ffffff%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-right pr-8",
        className
      )}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}