# AGENTS.md - Projeto D&D App

## Contexto do Projeto

**IMPORTANTE**: O diretório `5etools-src-translation-main/` é a **versão antiga** do projeto. O projeto atual está sendo reescrito no diretório `app/` com stack moderna.

## Stack Tecnológica (app/)
- React 18 + TypeScript + Vite
- Capacitor para build Android
- React Router DOM para navegação
- localStorage para persistência de fichas

## Estrutura Principal (app/src)

```
app/src/
├── components/
│   ├── characters/     # CharacterCreatePage, CharacterSheetPage, CharactersListPage
│   ├── data/           # Componentes genéricos de dados (listas, detalhes)
│   ├── home/           # HomePage
│   ├── layout/         # Navbar, SidebarPanel
│   ├── pages/          # Páginas de conteúdo (spells, items, classes, etc.)
│   └── ui/             # Componentes UI base (Button, Card, Badge, etc.)
├── config/             # Configuração de navegação
├── data/
│   └── characters/     # Store, constants, compendium (lógica de personagens)
├── hooks/              # Custom hooks (useDataSet, useSearchIndex, useSpellFilters)
├── pages/              # Páginas de alto nível
├── store/              # Zustand store (useAppStore - tema, etc.)
├── types/              # Tipos TypeScript globais
└── utils/              # Utilitários (cn, data, filter, format, parser, render-markup, search, strutil)
```

## Fluxo de Criação de Personagem

1. **CharacterCreatePage** - Wizard em 8 passos (Básico → Raça → Classe → Antecedente → Atributos → Perícias → Extra → Finalizar)
2. **parseStartingEquipment()** em `compendium.ts` processa `startingEquipment` da classe (formato 5etools)
3. **CharactersStore.save()** persiste no localStorage
4. **CharacterSheetPage** - Ficha com 7 abas: Combate, Resumo, Perícias, Magias, Características, Equipamento, Notas

## Dados 5etools (app/public/data/)

- `class/*.json` - Classes com `startingEquipment`, `classFeature`, `subclass`, etc.
- `races.json`, `backgrounds.json`, `items-base.json`, `items.json`
- `spells/*.json` - Magias por fonte
- `translations_*_pt-br.json` - Traduções

## Comandos Úteis

```bash
# Desenvolvimento
cd app && npm run dev

# Build produção
cd app && npm run build

# Build Android APK (novo script - usa app/ não 5etools-src-translation-main/)
./build-apk-new.sh [debug|release]

# Build Android APK (script antigo - usa 5etools-src-translation-main/)
./build-apk.sh

# Type check
cd app && npx tsc --noEmit
```

## Build APK - Novo Script (`build-apk-new.sh`)

O script faz:
1. `rm -rf app/dist` - Limpa build anterior
2. `npm run build` - Build Vite produção
3. `npx capacitor sync android` - Sincroniza assets
4. `./gradlew clean assembleDebug` - Build Gradle (Java 21, Android SDK 37)
5. Copia APK para `projeto-dnd.apk` na raiz

Requisitos:
- `JAVA_HOME=/home/openhands/java/jdk-21`
- `ANDROID_HOME=/home/openhands/android-sdk`

## Observações

- O parser de equipamento inicial (`parseStartingEquipment`) faz matching por nome em `items-base.json` - pode precisar de melhorias para lidar com escolhas complexas (ex: "arma marcial")
- `armorClass()` em `compendium.ts` calcula CA baseada em `char.armor.type` (LA/MA/HA) + DEX + escudo
- Tipos de armadura no 5etools: `LA` (Leve), `MA` (Média), `HA` (Pesada), `S` (Escudo)