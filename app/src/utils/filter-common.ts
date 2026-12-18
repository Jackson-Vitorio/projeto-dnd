/**
 * Filtros comuns baseados no 5etools antigo (FilterCommon)
 */

import { Parser } from "@/utils/parser"

export class FilterCommon {
  static getSpellSchoolFilter() {
    return {
      header: "Escola",
      items: ["A", "C", "D", "E", "I", "N", "T"],
      displayFnMini: (str: string) => Parser.spSchoolAndSubschoolsAbvsShort(str),
      displayFnTitle: (str: string) => Parser.spSchoolAndSubschoolsAbvsToFull(str),
      displayFn: (str: string) => Parser.spSchoolAndSubschoolsAbvsToFull(str),
    }
  }

  static getSpellLevelFilter() {
    return {
      header: "Nível",
      items: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
      displayFnMini: (str: string) => str,
      displayFnTitle: (str: string) => `Nível ${str}`,
      displayFn: (str: string) => str === "0" ? "Truque" : `Nível ${str}`,
    }
  }

  static getSpellTimeFilter() {
    return {
      header: "Tempo de Execução",
      items: ["1 ação", "1 bônus", "1 reação", "1 minuto", "1 hora", "8 horas", "12 horas", "24 horas"],
      displayFnMini: (str: string) => str,
      displayFnTitle: (str: string) => str,
      displayFn: (str: string) => str,
    }
  }

  static getSpellRangeFilter() {
    return {
      header: "Alcance",
      items: ["Toque", "Si mesmo", "Especial", "Vista", "9m", "15m", "18m", "30m", "36m", "45m", "60m", "90m", "120m", "150m"],
      displayFnMini: (str: string) => str,
      displayFnTitle: (str: string) => str,
      displayFn: (str: string) => str,
    }
  }

  static getSpellComponentsFilter() {
    return {
      header: "Componentes",
      items: ["V", "S", "M"],
      displayFnMini: (str: string) => str,
      displayFnTitle: (str: string) => str,
      displayFn: (str: string) => str,
    }
  }
}
