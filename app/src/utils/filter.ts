/**
 * Sistema de filtros baseado no 5etools antigo (Filter, MultiFilter)
 */

export interface FilterOpt {
  header: string
  items?: string[]
  nests?: Record<string, string[]>
  groupFn?: (item: Record<string, unknown>) => string
  mode?: "or" | "and"
  displayFnMini?: (str: string) => string
  displayFnTitle?: (str: string) => string
  displayFn?: (str: string) => string
  exclude?: boolean
}

export class Filter {
  header: string
  items: string[]
  nests: Record<string, string[]>
  groupFn: (item: Record<string, unknown>) => string
  mode: "or" | "and"
  displayFnMini: (str: string) => string
  displayFnTitle: (str: string) => string
  displayFn: (str: string) => string
  exclude: boolean
  activeItems: Set<string> = new Set()

  constructor(opts: FilterOpt) {
    this.header = opts.header
    this.items = opts.items ?? []
    this.nests = opts.nests ?? {}
    this.groupFn = opts.groupFn ?? (() => "")
    this.mode = opts.mode ?? "or"
    this.displayFnMini = opts.displayFnMini ?? ((s) => s)
    this.displayFnTitle = opts.displayFnTitle ?? ((s) => s)
    this.displayFn = opts.displayFn ?? ((s) => s)
    this.exclude = opts.exclude ?? false
  }

  isActive(item: string): boolean {
    return this.activeItems.has(item)
  }

  toggle(item: string): void {
    if (this.activeItems.has(item)) this.activeItems.delete(item)
    else this.activeItems.add(item)
  }

  clear(): void {
    this.activeItems.clear()
  }

  getActiveCount(): number {
    return this.activeItems.size
  }

  matches(item: Record<string, unknown>): boolean {
    if (this.activeItems.size === 0) return true

    if (this.items.length > 0) {
      const itemStr = String(item[this.header] ?? item["name"] ?? "")
      if (this.mode === "or") {
        return [...this.activeItems].some((a) => itemStr.toLowerCase().includes(a.toLowerCase()))
      }
      return [...this.activeItems].every((a) => itemStr.toLowerCase().includes(a.toLowerCase()))
    }

    if (this.groupFn) {
      const group = this.groupFn(item)
      return this.activeItems.has(group)
    }

    return true
  }

  renderMini(): string {
    if (this.activeItems.size === 0) return ""
    return [...this.activeItems].map((i) => this.displayFnMini(i)).join(", ")
  }

  renderTitle(): string {
    if (this.activeItems.size === 0) return ""
    return [...this.activeItems].map((i) => this.displayFnTitle(i)).join("; ")
  }
}

export class MultiFilter {
  header: string
  filters: Filter[]
  mode: "or" | "and" = "or"

  constructor(opts: { header: string; filters: Filter[]; mode?: "or" | "and" }) {
    this.header = opts.header
    this.filters = opts.filters
    this.mode = opts.mode ?? "or"
  }

  matches(item: Record<string, unknown>): boolean {
    if (this.filters.length === 0) return true

    const results = this.filters.map((f) => f.matches(item))

    if (this.mode === "or") return results.some(Boolean)
    return results.every(Boolean)
  }

  getActiveCount(): number {
    return this.filters.reduce((sum, f) => sum + f.getActiveCount(), 0)
  }

  clear(): void {
    this.filters.forEach((f) => f.clear())
  }
}

export class FilterManager {
  filters: Map<string, Filter | MultiFilter> = new Map()

  register(key: string, filter: Filter | MultiFilter): void {
    this.filters.set(key, filter)
  }

  get(key: string): Filter | MultiFilter | undefined {
    return this.filters.get(key)
  }

  matchesAll(item: Record<string, unknown>): boolean {
    for (const filter of this.filters.values()) {
      if (!filter.matches(item)) return false
    }
    return true
  }

  clearAll(): void {
    for (const filter of this.filters.values()) filter.clear()
  }

  getTotalActiveCount(): number {
    let total = 0
    for (const filter of this.filters.values()) {
      total += filter.getActiveCount()
    }
    return total
  }
}

export const filterManager = new FilterManager()
