/**
 * Utilitários de string baseados no 5etools antigo (StrUtil)
 */

export class StrUtil {
  static uppercaseFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  static toTitleCase(str: string): string {
    return str
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  }

  static getUniqueValues(items: Record<string, unknown>[], key: string): string[] {
    return Array.from(new Set(items.map((i) => i[key] as string))).sort()
  }

  static sortByName<T extends { name: string }>(items: T[]): T[] {
    return [...items].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  }
}
