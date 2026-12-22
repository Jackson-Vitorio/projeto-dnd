import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { rollD20, rollDamage, type D20Roll, type DamageRoll, type RollMode } from "@/utils/dice"
import { Modal } from "./ui"
import { signed } from "./calc"

export interface DamageSpec { label: string; formula: string; flat: number; type?: string }

type Popup =
  | { kind: "d20"; label: string; bonus: number; roll: D20Roll; damage?: DamageSpec }
  | { kind: "damage"; label: string; spec: DamageSpec; roll: DamageRoll }

interface RollApi {
  check: (label: string, bonus: number) => void
  attack: (label: string, bonus: number, damage?: DamageSpec) => void
  damage: (spec: DamageSpec, crit?: boolean) => void
  history: string[]
  clearHistory: () => void
}

const Ctx = createContext<RollApi | null>(null)
export function useRoll(): RollApi {
  const v = useContext(Ctx)
  if (!v) throw new Error("useRoll precisa de <RollProvider>")
  return v
}

/** Cores: crítico = verde, falha crítica = vermelho, demais = cor do tema. */
export function rollTone(crit: boolean, fumble: boolean) {
  if (crit) return { state: "crit", box: "border-success bg-success/10", text: "text-success" }
  if (fumble) return { state: "fumble", box: "border-danger bg-danger/10", text: "text-danger" }
  return { state: "normal", box: "border-accent bg-accent/10", text: "text-accent" }
}

export function RollProvider({ children }: { children: ReactNode }) {
  const [popup, setPopup] = useState<Popup | null>(null)
  const [mode, setMode] = useState<RollMode>("normal")
  const [history, setHistory] = useState<string[]>([])
  const log = useCallback((line: string) => setHistory((h) => [line, ...h].slice(0, 12)), [])

  const doD20 = useCallback((label: string, bonus: number, m: RollMode, damage?: DamageSpec) => {
    const roll = rollD20(bonus, m)
    log(`${label}: d20 ${roll.rolls.join("/")} ${signed(bonus)} = ${roll.total}${roll.crit ? " (crítico)" : roll.fumble ? " (falha crítica)" : ""}`)
    setPopup({ kind: "d20", label, bonus, roll, damage })
  }, [log])

  const doDamage = useCallback((spec: DamageSpec, crit: boolean) => {
    const roll = rollDamage(spec.formula, spec.flat, crit)
    log(`${spec.label}: ${roll.total}${crit ? " (crítico)" : ""}`)
    setPopup({ kind: "damage", label: spec.label, spec, roll })
  }, [log])

  const api = useMemo<RollApi>(() => ({
    check: (label, bonus) => doD20(label, bonus, mode),
    attack: (label, bonus, damage) => doD20(label, bonus, mode, damage),
    damage: (spec, crit = false) => doDamage(spec, crit),
    history,
    clearHistory: () => setHistory([]),
  }), [doD20, doDamage, mode, history])

  const changeMode = (m: RollMode) => {
    setMode(m)
    if (popup?.kind === "d20") doD20(popup.label, popup.bonus, m, popup.damage)
  }

  return (
    <Ctx.Provider value={api}>
      {children}
      {popup && (
        <Modal onClose={() => setPopup(null)} footer={<>
          {popup.kind === "d20" && popup.damage && <Button onClick={() => doDamage({ ...popup.damage!, label: `Dano: ${popup.damage!.label}` }, popup.roll.crit)}>Rolar dano</Button>}
          <Button variant="outline" onClick={() => popup.kind === "d20" ? doD20(popup.label, popup.bonus, mode, popup.damage) : doDamage(popup.spec, popup.roll.crit)}>Rolar de novo</Button>
          <Button variant="outline" onClick={() => setPopup(null)}>Fechar</Button>
        </>}>
          {popup.kind === "d20" ? <D20View popup={popup} mode={mode} onMode={changeMode} /> : <DamageView popup={popup} />}
        </Modal>
      )}
    </Ctx.Provider>
  )
}

function D20View({ popup, mode, onMode }: { popup: Extract<Popup, { kind: "d20" }>; mode: RollMode; onMode: (m: RollMode) => void }) {
  const { roll } = popup
  const tone = rollTone(roll.crit, roll.fumble)
  return (
    <div data-testid="roll-popup" data-roll-state={tone.state} className={`space-y-3 rounded-xl border-2 p-4 text-center ${tone.box}`}>
      <div className="text-sm text-muted">{popup.label}</div>
      <div data-testid="roll-total" className={`text-6xl font-bold ${tone.text}`}>{roll.total}</div>
      {(roll.crit || roll.fumble) && <div className={`text-lg font-bold ${tone.text}`}>{roll.crit ? "Crítico!" : "Falha crítica!"}</div>}
      <div className="flex items-center justify-center gap-2 font-mono text-sm text-fg">
        {roll.rolls.map((r, i) => <span key={i} className={`rounded border px-2 py-1 ${r === roll.natural && (roll.rolls.length === 1 || roll.rolls.indexOf(r) === i) ? "border-white/40 font-bold" : "border-white/10 opacity-50 line-through"}`}>d20: {r}</span>)}
        <span>{signed(popup.bonus)}</span>
      </div>
      <div className="flex justify-center gap-1">
        {([["normal", "Normal"], ["advantage", "Vantagem"], ["disadvantage", "Desvantagem"]] as [RollMode, string][]).map(([m, label]) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => onMode(m)}
            className={`rounded-lg px-2 py-1 text-xs ${mode === m ? "bg-accent text-white" : "bg-white/5 text-fg"}`}>{label}</button>
        ))}
      </div>
    </div>
  )
}

function DamageView({ popup }: { popup: Extract<Popup, { kind: "damage" }> }) {
  const { roll } = popup
  const tone = rollTone(roll.crit, false)
  return (
    <div data-testid="roll-popup" data-roll-state={tone.state} className={`space-y-3 rounded-xl border-2 p-4 text-center ${tone.box}`}>
      <div className="text-sm text-muted">{popup.label}</div>
      <div data-testid="roll-total" className={`text-6xl font-bold ${tone.text}`}>{roll.total}</div>
      {popup.spec.type && <div className="text-sm text-fg">{popup.spec.type}</div>}
      {roll.crit && <div className={`text-lg font-bold ${tone.text}`}>Dano crítico (dados dobrados)</div>}
      <div className="font-mono text-sm text-fg">
        {roll.dice.map((g, i) => <span key={i} className="mr-2">[{g.join(", ")}]</span>)}
        {roll.flat !== 0 && <span>{signed(roll.flat)}</span>}
      </div>
    </div>
  )
}
