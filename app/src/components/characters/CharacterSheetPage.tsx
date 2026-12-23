import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { CharactersStore, SAVE_ERROR_EVENT } from "@/data/characters/store"
import { ensureDefaultUnarmed, isAnyCaster } from "@/data/characters/constants"
import { backgroundSkills, loadBackgrounds, loadClasses, useLoad } from "@/data/characters/compendium"
import { buildSheet, SheetContext, type EditSpec } from "./sheet/context"
import { EditPopup } from "./sheet/EditPopup"
import { LevelPopup } from "./sheet/LevelPopup"
import { RollProvider, useRoll } from "./sheet/roller"
import type { Any } from "./sheet/calc"
import { CombatTab } from "./sheet/tabs/CombatTab"
import { EquipmentTab } from "./sheet/tabs/EquipmentTab"
import { FeaturesTab } from "./sheet/tabs/FeaturesTab"
import { NotesTab } from "./sheet/tabs/NotesTab"
import { SkillsTab } from "./sheet/tabs/SkillsTab"
import { SpellsTab } from "./sheet/tabs/SpellsTab"
import { SummaryTab } from "./sheet/tabs/SummaryTab"

const TABS = ["Resumo", "Combate", "Perícias", "Magias", "Características", "Equipamento", "Notas"] as const
type Tab = (typeof TABS)[number]

function RollHistory() {
  const { history, clearHistory } = useRoll()
  return (
    <details className="rounded-lg border border-white/10 bg-white/5 p-2">
      <summary className="cursor-pointer text-sm font-semibold text-muted">Histórico de rolagens ({history.length})</summary>
      <div className="mt-2 flex flex-wrap gap-1 text-xs">
        {history.map((r, i) => <span key={i} className="break-words rounded border border-white/5 bg-white/10 px-2 py-1">{r}</span>)}
        {history.length === 0 && <span className="text-muted">Sem rolagens ainda</span>}
      </div>
      {history.length > 0 && <Button size="sm" variant="outline" className="mt-2" onClick={clearHistory}>Limpar</Button>}
    </details>
  )
}

export function CharacterSheetPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [char, setChar] = useState<Any | null>(null)
  const charRef = useRef<Any | null>(null)
  const [tab, setTab] = useState<Tab>("Resumo")
  const [edit, setEdit] = useState<EditSpec | null>(null)
  const [levelTo, setLevelTo] = useState<number | null>(null)
  const [saveError, setSaveError] = useState("")
  const classes = useLoad(loadClasses)
  const backgrounds = useLoad(loadBackgrounds)

  useEffect(() => {
    const c = id ? CharactersStore.getById(id) : null
    if (!c) { navigate("/characters"); return }
    ensureDefaultUnarmed(c)
    charRef.current = c
    setChar(c)
  }, [id, navigate])

  useEffect(() => {
    const handler = (e: Event) => setSaveError(String((e as CustomEvent).detail || "erro desconhecido"))
    window.addEventListener(SAVE_ERROR_EVENT, handler)
    return () => window.removeEventListener(SAVE_ERROR_EVENT, handler)
  }, [])

  /** Sempre parte da ficha MAIS RECENTE (ref), então popups e callbacks antigos nunca sobrescrevem dados novos. */
  const update = useCallback((patch: Any) => {
    const base = charRef.current
    if (!base) return
    setSaveError("")
    const next = CharactersStore.save({ ...base, ...patch })
    charRef.current = next
    setChar(next)
  }, [])

  const cls = useMemo(
    () => (char ? (classes.value || []).find((c: Any) => c.name === char.className && (!char.classSource || c.source === char.classSource)) || null : null),
    [char, classes.value],
  )
  const bgSkills = useMemo(
    () => backgroundSkills((backgrounds.value || []).find((b: Any) => b.name === char?.background && (!char?.backgroundSource || b.source === char.backgroundSource))),
    [char, backgrounds.value],
  )
  const sheet = useMemo(
    () => (char ? buildSheet(char, update, cls, setEdit, (to) => { if (to >= 1 && to <= 20 && to !== (char.level || 1)) setLevelTo(to) }, bgSkills) : null),
    [char, cls, update, bgSkills],
  )

  if (!char || !sheet) return null
  const tabs = TABS.filter((t) => t !== "Magias" || isAnyCaster(char))
  const level = char.level || 1
  const raceName = char.race?.name

  return (
    <RollProvider>
      <SheetContext.Provider value={sheet}>
        <div className="sheet-root mx-auto w-full min-w-0 max-w-5xl space-y-3 overflow-x-hidden px-3 py-3" data-testid="sheet-root">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <Button variant="outline" onClick={() => navigate("/characters")}>Voltar</Button>
            <div className="min-w-0 text-right">
              <h1 className="break-words text-xl font-bold text-fg">{char.name}</h1>
              <p className="break-words text-xs text-muted">{[raceName, char.className, char.subclass].filter(Boolean).join(" · ")}</p>
            </div>
          </div>

          {saveError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-sm text-red-300">Não foi possível salvar a ficha neste aparelho: {saveError}. Faça um backup (Exportar na lista de fichas) e libere espaço.</p>}

          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3">
            <span className="text-sm font-bold text-fg">Nível: <span data-testid="level">{level}</span></span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={level <= 1} aria-label="Diminuir nível" onClick={() => sheet.openLevel(level - 1)}>−</Button>
              <Button size="sm" aria-label="Aumentar nível" disabled={level >= 20} onClick={() => sheet.openLevel(level + 1)}>+</Button>
            </div>
          </div>

          <RollHistory />

          <div role="tablist" className="grid grid-cols-3 gap-1">
            {tabs.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                className={`min-w-0 break-words rounded-lg px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${tab === t ? "bg-accent text-white" : "bg-white/5 text-fg hover:bg-white/10"}`}>{t}</button>
            ))}
          </div>

          <div className="min-w-0">
            {tab === "Resumo" && <SummaryTab />}
            {tab === "Combate" && <CombatTab />}
            {tab === "Perícias" && <SkillsTab />}
            {tab === "Magias" && isAnyCaster(char) && <SpellsTab />}
            {tab === "Características" && <FeaturesTab />}
            {tab === "Equipamento" && <EquipmentTab />}
            {tab === "Notas" && <NotesTab />}
          </div>
        </div>

        {edit && <EditPopup key={edit.field} spec={edit} sheet={sheet} onClose={() => setEdit(null)} />}
        {levelTo !== null && <LevelPopup to={levelTo} sheet={sheet} onClose={() => setLevelTo(null)} />}
      </SheetContext.Provider>
    </RollProvider>
  )
}
