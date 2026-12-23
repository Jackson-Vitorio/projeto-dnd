import { useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { CharactersStore } from "@/data/characters/store"
import {
  ABILITY_ABVS, ABILITY_SHORT, CLASS_HIT_DICE, CLASS_SKILLS, SKILL_KEY_TO_PT, STANDARD_ARRAY,
  POINT_BUY_COSTS, POINT_BUY_BUDGET, calcMod, rollAbilityScoreDropLowest, createDefaultCharacter,
} from "@/data/characters/constants"
import {
  abilityOptions, backgroundSkills, entryText, hitPoints, hpBonus, keyOf, languagesOf, loadBackgrounds, loadClasses,
  loadRaces, raceSkills, raceSpeed, skillChoices, useLoad,
} from "@/data/characters/compendium"
import { Button } from "@/components/ui/button"

type Any = Record<string, any>
type Method = "standard" | "pointbuy" | "roll"

const STEPS = ["Básico", "Raça", "Classe", "Antecedente", "Atributos", "Perícias", "Extra", "Finalizar"]
const ALIGNMENTS = ["Leal Bom", "Neutro Bom", "Caótico Bom", "Leal Neutro", "Neutro", "Caótico Neutro", "Leal Mau", "Neutro Mau", "Caótico Mau"]
const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"
const NONE: Record<string, number | null> = { str: null, dex: null, con: null, int: null, wis: null, cha: null }
const BUY_START: Record<string, number> = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }
const short = (a: string) => ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-sm font-medium text-fg">{label}</span>{children}</label>
}

/* Agrupa itens por nome base, mostrando nome + fonte. Retorna grupos únicos. */
function groupByBase(list: Any[] | null) {
  if (!list) return []
  const byName = new Map<string, { base: string; sources: string[]; items: Any[] }>()
  list.forEach((x) => {
    const key = x.name
    const existing = byName.get(key)
    if (existing) {
      existing.items.push(x)
      if (x.source && !existing.sources.includes(x.source)) existing.sources.push(x.source)
    } else {
      byName.set(key, { base: key, sources: x.source ? [x.source] : [], items: [x] })
    }
  })
  return Array.from(byName.values())
}

function PickerGrouped({ label, list, value, onPick }: { label: string; list: Any[] | null; value: Any | null; onPick: (v: Any | null) => void }) {
  const groups = groupByBase(list).map((g) => ({ ...g, items: [...g.items].sort((a, b) => String(a.source).localeCompare(String(b.source))) }))
  const current = value ? String(value.name) : ""
  const group = groups.find((g) => g.base === current)

  return (
    <Field label={label}>
      <select className={FIELD} value={current} onChange={(e) => {
        const g = groups.find((g) => g.base === e.target.value)
        // Já seleciona a 1ª fonte; se houver várias, os botões de livro abaixo permitem trocar.
        onPick(g ? g.items[0] : null)
      }}>
        <option value="">{list ? "Selecione" : "Carregando…"}</option>
        {groups.map((g) => <option key={g.base} value={g.base}>{g.base}{g.items.length > 1 ? ` (${g.items.length} fontes)` : ""}</option>)}
      </select>
      {group && group.items.length > 1 && (
        <div className="mt-2 space-y-1">
          <p className="text-xs text-muted">Livro (toque para trocar):</p>
          {group.items.map((x) => {
            const active = value ? keyOf(x) === keyOf(value) : false
            return (
              <button key={keyOf(x)} type="button" aria-pressed={active}
                className={`w-full text-left border rounded px-2 py-2 text-sm hover:bg-white/10 ${active ? "border-accent bg-accent/20 text-fg" : "border-white/10 bg-card"}`}
                onClick={() => onPick(x)}>
                {active ? "✓ " : ""}{x.name} <span className="text-xs text-muted">[{x.source || "?"}]</span>
              </button>
            )
          })}
        </div>
      )}
    </Field>
  )
}

function Details({ entries }: { entries?: any[] }) {
  if (!entries?.length) return null
  return <div className="max-h-64 overflow-y-auto text-sm text-muted whitespace-pre-wrap border border-white/10 rounded p-3">{entryText(entries)}</div>
}

export function CharacterCreatePage() {
  const navigate = useNavigate()
  const races = useLoad(loadRaces)
  const classes = useLoad(loadClasses)
  const backgrounds = useLoad(loadBackgrounds)

  const [step, setStep] = useState(0)
  const [name, setName] = useState("")
  const [playerName, setPlayerName] = useState("")
  const [alignment, setAlignment] = useState("Neutro")
  const [race, setRace] = useState<Any | null>(null)
  const [cls, setCls] = useState<Any | null>(null)
  const [background, setBackground] = useState<Any | null>(null)
  const [subclass, setSubclass] = useState<Any | null>(null)
  const [method, setMethod] = useState<Method>("standard")
  const [assigned, setAssigned] = useState(NONE)
  const [bought, setBought] = useState(BUY_START)
  const [rolls, setRolls] = useState<number[]>([])
  const [raceChoices, setRaceChoices] = useState<string[]>([])
  const [bgChoices, setBgChoices] = useState<string[]>([])
  const [raceMode, setRaceMode] = useState(0)
  const [bgMode, setBgMode] = useState(0)
  const [skills, setSkills] = useState<string[]>([])
  const [raceSk, setRaceSk] = useState<string[]>([])
  const [bgSk, setBgSk] = useState<string[]>([])
  const [extraChoices, setExtraChoices] = useState<Record<string, string>>({})

  const pool = method === "standard" ? STANDARD_ARRAY : rolls
  const base = (a: string) => method === "pointbuy" ? bought[a] : assigned[a] === null ? 10 : pool[assigned[a]!]
  const raceAbility = abilityOptions(race, raceMode)
  const bgAbility = abilityOptions(background, bgMode)
  const bonus = (a: string) =>
    (raceAbility.fixed[a] || 0) + (bgAbility.fixed[a] || 0) +
    raceAbility.picks.reduce((sum, p, i) => sum + (raceChoices[i] === a ? p.amount : 0), 0) +
    bgAbility.picks.reduce((sum, p, i) => sum + (bgChoices[i] === a ? p.amount : 0), 0)
  const spent = ABILITY_ABVS.reduce((sum, a) => sum + POINT_BUY_COSTS[bought[a]], 0)
  const skillDef = cls ? CLASS_SKILLS[cls.name] : null
  const fromBg = backgroundSkills(background)
  const fromRace = raceSkills(race)
  const fixedSk = [...fromBg, ...fromRace]
  const raceOpt = skillChoices(race)
  const bgOpt = skillChoices(background)
  const racePicked = raceSk.filter((s) => raceOpt?.from.includes(s) && !fixedSk.includes(s))
  const bgPicked = bgSk.filter((s) => bgOpt?.from.includes(s) && !fixedSk.includes(s) && !racePicked.includes(s))
  const originSk = [...fixedSk, ...racePicked, ...bgPicked]
  const chosen = skills.filter((s) => skillDef?.skills.includes(s) && !originSk.includes(s))
  const originPicker = (title: string, opt: ReturnType<typeof skillChoices>, picked: string[], set: (v: string[]) => void) => opt && (
    <div className="space-y-2">
      <p className="text-sm text-muted">{title}: escolha {opt.count} ({picked.length}/{opt.count})</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {opt.from.map((s) => (
          <Button key={s} size="sm" variant={picked.includes(s) ? "primary" : "outline"} disabled={!picked.includes(s) && originSk.includes(s)}
            onClick={() => set(picked.includes(s) ? picked.filter((x) => x !== s) : picked.length < opt.count ? [...picked, s] : picked)}>
            {SKILL_KEY_TO_PT[s]}
          </Button>
        ))}
      </div>
    </div>
  )
  const loadError = races.error || classes.error || backgrounds.error

  const [formError, setFormError] = useState("")
  const missing: { label: string; step: number }[] = []
  if (!name.trim()) missing.push({ label: "Nome do personagem", step: 0 })
  if (!cls) missing.push({ label: "Classe", step: 2 })

  function tryFinish() {
    setFormError("")
    if (missing.length) {
      setFormError(`Para criar o personagem, falta preencher: ${missing.map((m) => m.label).join(" e ")}.`)
      setStep(missing[0].step)
      return
    }
    try {
      finish()
    } catch (e) {
      console.error("Erro ao criar personagem:", e)
      setFormError(`Não foi possível criar o personagem: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  function finish() {
    const scores = Object.fromEntries(ABILITY_ABVS.map((a) => [a, base(a)]))
    const rawScores = Object.fromEntries(ABILITY_ABVS.map((a) => [a, bonus(a)]))
    const hp = hitPoints(cls!.name as keyof typeof CLASS_HIT_DICE, 1, scores.con + rawScores.con) + hpBonus({ race, className: cls!.name, subclass: subclass?.name }, 1)
    const char = CharactersStore.save({
      ...createDefaultCharacter(),
      name: name.trim(), playerName, alignment, race,
      className: cls!.name, classSource: cls!.source, subclass: subclass?.name || null, subclassSource: subclass?.source || null,
      background: background?.name || null, backgroundSource: background?.source || null,
      scores, rawScores,
      extraChoices,
      speed: raceSpeed(race),
      hp: { max: hp, current: hp, temp: 0 },
      proficiencies: [...new Set([...chosen, ...originSk])],
      languages: languagesOf(race, background),
      inventory: [],
    })
    if (!CharactersStore.getById(char.id)) {
      throw new Error("a ficha não foi salva (armazenamento do aparelho cheio ou bloqueado).")
    }
    navigate(`/characters/${char.id}`)
  }

  const signedN = (n: number) => `${n > 0 ? "+" : ""}${n}`
  const originBonus = (title: string, selected: boolean, opts: ReturnType<typeof abilityOptions>, values: string[], setValues: (v: string[]) => void, setMode: (m: number) => void) => {
    const fixedText = Object.entries(opts.fixed).map(([a, n]) => `${short(a)} ${signedN(n)}`).join(", ")
    const pending = opts.picks.length > 0 && opts.picks.filter((_, i) => values[i]).length < opts.picks.length
    return (
      <div className="border border-white/10 rounded-lg p-3 space-y-2" data-testid={`bonus-${title}`}>
        <p className="text-sm font-semibold text-fg">Bônus de atributo: {title}</p>
        {!selected && <p className="text-sm text-muted">Escolha {title === "raça" ? "uma raça" : "um antecedente"} primeiro.</p>}
        {selected && fixedText && <p className="text-sm text-fg">Fixo: {fixedText}</p>}
        {selected && opts.modes.length > 1 && (
          <Field label="Distribuição">
            <select className={FIELD} value={opts.mode} onChange={(e) => { setMode(Number(e.target.value)); setValues([]) }}>
              {opts.modes.map((m, i) => <option key={i} value={i}>{m}</option>)}
            </select>
          </Field>
        )}
        {selected && opts.picks.map((p, i) => (
          <Field key={title + i} label={`Bônus +${p.amount} (${title})`}>
            <select className={FIELD} value={values[i] || ""} onChange={(e) => { const next = [...values]; next[i] = e.target.value; setValues(next) }}>
              <option value="">Selecione</option>
              {p.from.map((a) => <option key={a} value={a} disabled={values.some((v, j) => v === a && j !== i)}>{short(a)}</option>)}
            </select>
          </Field>
        ))}
        {selected && !fixedText && opts.picks.length === 0 && <p className="text-sm text-muted">Esta origem não concede bônus de atributo.</p>}
        {selected && pending && <p className="text-xs text-danger">Escolhas pendentes: faltam {opts.picks.length - opts.picks.filter((_, i) => values[i]).length}.</p>}
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={() => navigate("/characters")}>Cancelar</Button>
        <h1 className="text-xl font-bold text-fg">Criar Personagem</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <Button key={s} size="sm" variant={i === step ? "primary" : "outline"} onClick={() => setStep(i)}>{s}</Button>
        ))}
      </div>

      {loadError && <p className="text-danger text-sm">Não foi possível carregar os dados ({loadError}). Confira se a pasta data está em app/public/data.</p>}

      {step === 0 && (<div className="space-y-3">
        <Field label="Nome do personagem"><input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Nome do jogador"><input className={FIELD} value={playerName} onChange={(e) => setPlayerName(e.target.value)} /></Field>
        <Field label="Alinhamento">
          <select className={FIELD} value={alignment} onChange={(e) => setAlignment(e.target.value)}>{ALIGNMENTS.map((a) => <option key={a}>{a}</option>)}</select>
        </Field>
      </div>)}

      {step === 1 && (<div className="space-y-3">
        <PickerGrouped label="Raça" list={races.value} value={race} onPick={(v) => { setRace(v); setRaceChoices([]); setRaceMode(0); setRaceSk([]) }} />
        {race && <p className="text-sm text-fg">Deslocamento: {raceSpeed(race)} pés</p>}
        <Details entries={race?.entries} />
      </div>)}

      {step === 2 && (<div className="space-y-3">
        <PickerGrouped label="Classe" list={classes.value} value={cls} onPick={(v) => { setCls(v); setSkills([]); setExtraChoices({}); setSubclass(null) }} />
        {cls && <p className="text-sm text-fg">Dado de vida: d{CLASS_HIT_DICE[cls.name as keyof typeof CLASS_HIT_DICE]}</p>}
        <Details entries={(cls?.features || []).filter((f: Any) => f.level === 1)} />
      </div>)}

      {step === 3 && (<div className="space-y-3">
        <PickerGrouped label="Antecedente" list={backgrounds.value} value={background} onPick={(v) => { setBackground(v); setBgChoices([]); setBgMode(0); setBgSk([]) }} />
        <Details entries={background?.entries} />
      </div>)}

      {step === 4 && (<div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(["standard", "pointbuy", "roll"] as Method[]).map((m) => (
            <Button key={m} size="sm" variant={method === m ? "primary" : "outline"} onClick={() => { setMethod(m); setAssigned(NONE) }}>
              {m === "standard" ? "Array padrão" : m === "pointbuy" ? "Compra de pontos" : "Rolar dados"}
            </Button>
          ))}
        </div>
        {method === "pointbuy" && <p className="text-sm text-muted">Pontos restantes: {POINT_BUY_BUDGET - spent}</p>}
        {method === "roll" && (
          <Button onClick={() => { setRolls([1, 2, 3, 4, 5, 6].map(rollAbilityScoreDropLowest)); setAssigned(NONE) }}>Rolar 4d6 (descarta o menor)</Button>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ABILITY_ABVS.map((a) => {
            const total = base(a) + bonus(a)
            const next = POINT_BUY_COSTS[bought[a] + 1]
            return (
              <div key={a} className="border border-white/10 rounded-lg p-2 text-center space-y-1">
                <div className="text-xs text-muted">{short(a)}</div>
                <div className="font-mono text-xl font-bold">{total} <span className="text-sm">({calcMod(total) >= 0 ? "+" : ""}{calcMod(total)})</span></div>
                {bonus(a) !== 0 && <div className="text-xs text-accent">base {base(a)} {signedN(bonus(a))}</div>}
                {method === "pointbuy" ? (
                  <div className="flex justify-center gap-2">
                    <Button size="sm" variant="outline" disabled={bought[a] <= 8} onClick={() => setBought({ ...bought, [a]: bought[a] - 1 })}>-</Button>
                    <Button size="sm" variant="outline" disabled={next === undefined || spent - POINT_BUY_COSTS[bought[a]] + next > POINT_BUY_BUDGET} onClick={() => setBought({ ...bought, [a]: bought[a] + 1 })}>+</Button>
                  </div>
                ) : (
                  <select aria-label={`Valor de ${short(a)}`} className={FIELD} value={assigned[a] === null ? "" : String(assigned[a])}
                    onChange={(e) => setAssigned({ ...assigned, [a]: e.target.value === "" ? null : Number(e.target.value) })}>
                    <option value="">{pool.length ? "Escolher valor" : "Role os dados"}</option>
                    {pool.map((v, i) => (
                      <option key={i} value={i} disabled={ABILITY_ABVS.some((o) => o !== a && assigned[o] === i)}>{v}</option>
                    ))}
                  </select>
                )}
              </div>
            )
          })}
        </div>
        {originBonus("raça", !!race, raceAbility, raceChoices, setRaceChoices, setRaceMode)}
        {originBonus("antecedente", !!background, bgAbility, bgChoices, setBgChoices, setBgMode)}
      </div>)}

      {step === 5 && (<div className="space-y-3">
        {!skillDef && <p className="text-sm text-muted">Escolha uma classe primeiro.</p>}
        {skillDef && <p className="text-sm text-muted">Escolha {skillDef.count} perícias ({chosen.length}/{skillDef.count})</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {skillDef?.skills.map((s) => (
            <Button key={s} size="sm" disabled={originSk.includes(s)} variant={chosen.includes(s) || originSk.includes(s) ? "primary" : "outline"}
              onClick={() => setSkills(chosen.includes(s) ? chosen.filter((x) => x !== s) : chosen.length < skillDef.count ? [...chosen, s] : chosen)}>
              {SKILL_KEY_TO_PT[s] || s}
            </Button>
          ))}
        </div>
        {originPicker("Raça", raceOpt, racePicked, setRaceSk)}
        {originPicker("Antecedente", bgOpt, bgPicked, setBgSk)}
        {fromRace.length > 0 && <p className="text-xs text-muted">Da raça: {fromRace.map((s) => SKILL_KEY_TO_PT[s]).join(", ")}</p>}
        {fromBg.length > 0 && <p className="text-xs text-muted">Do antecedente: {fromBg.map((s) => SKILL_KEY_TO_PT[s]).join(", ")}</p>}
      </div>)}

      {step === 6 && (<div className="space-y-3">
        <p className="text-sm text-muted">Escolhas especiais da classe (nível 1):</p>
        <div className="space-y-2">
          {(cls?.subclasses || []).length > 0 && (
            <div>
              <Field label="Subclasse">
                <select className={FIELD} value={subclass?.name || ""} onChange={(e) => {
                  const s = (cls?.subclasses || []).find((x: Any) => x.name === e.target.value)
                  setSubclass(s || null)
                }}>
                  <option value="">Selecione</option>
                  {(cls?.subclasses || []).map((s: Any) => (
                    <option key={keyOf(s)} value={s.name}>{s.name} [{s.source || "?"}]</option>
                  ))}
                </select>
              </Field>
              {subclass && <p className="text-xs text-muted">Características de subclasse: {(subclass.subclassFeatures || []).join(", ") || "—"}</p>}
            </div>
          )}
          {cls?.subclassOptions?.map((opt: Any, i: number) => (
            <Field key={String(i)} label={String(opt.label)}>
              <select className={FIELD} value={extraChoices[String(opt.key)] || ""} onChange={(e) => setExtraChoices({ ...extraChoices, [String(opt.key)]: e.target.value })}>
                <option value="">Selecione</option>
                {opt.options.map((o: any) => <option key={String(o)} value={String(o)}>{String(o)}</option>)}
              </select>
            </Field>
          ))}
          {!cls?.subclasses?.length && !cls?.subclassOptions?.length && <p className="text-xs text-muted">Esta classe não tem escolhas extras no nível 1.</p>}
        </div>
      </div>)}

      {step === 7 && (<div className="space-y-2 text-sm text-fg">
        {[["Nome", name.trim()], ["Raça", race?.name], ["Classe", cls?.name], ["Antecedente", background?.name]].map(([l, v]) => (
          <div key={l} className="flex justify-between border-b border-white/10 py-1"><span>{l}</span><span>{v || "falta preencher"}</span></div>
        ))}
        {missing.length > 0 && (
          <p role="status" className="text-sm text-danger">Falta preencher: {missing.map((m) => m.label).join(" e ")}.</p>
        )}
        <Button onClick={tryFinish}>Criar personagem</Button>
      </div>)}

      {formError && (missing.length > 0 || formError.startsWith("Não foi possível")) && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-sm text-red-300">{formError}</p>
      )}

      <div className="flex justify-between">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Voltar</Button>
        <Button variant="outline" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>Avançar</Button>
      </div>
    </div>
  )
}
