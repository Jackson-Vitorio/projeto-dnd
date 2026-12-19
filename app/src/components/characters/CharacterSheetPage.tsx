import { useEffect, useRef, useState, type ReactNode } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { CharactersStore } from "@/data/characters/store"
import {
  ABILITY_ABVS, ABILITY_SHORT, CLASS_HIT_DICE, CLASS_SAVES, SKILLS, SKILL_KEY_TO_PT,
  calcMod, calcProfBonus, ensureDefaultUnarmed, isAnyCaster,
} from "@/data/characters/constants"
import {
  armorClass, entryText, hitPoints, keyOf, loadClasses, spellSlots, totalScore, useLoad,
} from "@/data/characters/compendium"
import { Button } from "@/components/ui/button"

type Any = Record<string, any>
type Update = (patch: Any) => void

const TABS = ["Combate", "Resumo", "Perícias", "Magias", "Características", "Equipamento", "Notas"]
const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"
const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))
const LONG_PRESS_MS = 450

/* ---------- toque curto vs longa pressão (segurar) ---------- */
function Pressable({ children, onTap, onLongPress, className }:{
  children: ReactNode; onTap?: () => void; onLongPress?: () => void; className?: string }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longFired = useRef(false)
  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null } }
  const begin = () => {
    longFired.current = false
    clear()
    timer.current = setTimeout(() => { timer.current = null; longFired.current = true; onLongPress?.() }, LONG_PRESS_MS)
  }
  // Soltar = toque (se não foi pressão longa). Sair do elemento ou o navegador cancelar (rolagem) NÃO conta como toque.
  const end = () => { const wasPending = timer.current !== null; clear(); if (wasPending && !longFired.current) onTap?.() }
  return (
    <div className={className} onPointerDown={begin} onPointerUp={end} onPointerLeave={clear} onPointerCancel={clear}>
      {children}
    </div>
  )
}

/* ---------- Stat exibível e editável ---------- */
function Stat({ label, value, editable = false, onTap, onLongPress, edited }:{
  label: string; value: ReactNode; editable?: boolean; onTap?: () => void;
  onLongPress?: () => void; edited?: boolean }) {
  return (
    <Pressable onTap={onTap} onLongPress={editable ? onLongPress : undefined}
      className={`p-3 border border-white/10 rounded-lg bg-white/5 text-center flex flex-col items-center gap-1 cursor-pointer`}>
      <div className="text-xs text-muted">{label}</div>
      <div className={`font-mono font-bold ${edited ? 'text-accent' : 'text-fg'}`}>{value}</div>
    </Pressable>
  )
}

/* ---------- popup de edição manual (segurar no valor) ---------- */
function EditPopup({ open, onClose, onSave, working, prof, exp, setWorking, setProf, setExp }:{
  open: { field: string; label: string; kind: string } | null;
  onClose: () => void; onSave: (patch: Any) => void;
  working: string; prof: boolean; exp: boolean;
  setWorking: (v: string) => void; setProf: (v: boolean) => void; setExp: (v: boolean) => void }) {
  if (!open) return null
  const isSkill = open.kind === "skill"
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-fg mb-4">Editar {open.label}</h2>
        <p className="text-xs text-muted mb-4">Valores editados manualmente ficam em destaque (azul).</p>

        {isSkill && (
          <div className="space-y-4 mb-6">
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <input type="checkbox" className="rounded border-white/10 bg-card text-accent focus:ring-accent"
                defaultChecked={prof} onChange={(e) => setProf(e.target.checked)} />
              <span className="text-sm text-fg group-hover:text-accent transition-colors">Proficiente nesta perícia</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <input type="checkbox" className="rounded border-white/10 bg-card text-accent focus:ring-accent"
                defaultChecked={exp} onChange={(e) => setExp(e.target.checked)} />
              <span className="text-sm text-fg group-hover:text-accent transition-colors">Especialização (expertise)</span>
            </label>
          </div>
        )}

        <div className="mb-6">
          <label className="block text-xs text-muted mb-1">Valor</label>
          <input className={FIELD} defaultValue={working} autoFocus onChange={(e) => setWorking(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave({ field: open.field, value: working, kind: open.kind, prof, exp })}>
            Salvar
          </Button>
        </div>
      </div>
    </div>
  )
}


/* ---------- popup de subida de nível ---------- */
function LevelPopup({ open, onClose, char, cls, onChooseSubclass }:{
  open: { from: number; to: number } | null; onClose: () => void; char: Any; cls: Any | null | undefined;
  onChooseSubclass: (sub: Any) => void }) {
  if (!open) return null
  const { from, to } = open
  const hd = CLASS_HIT_DICE[char.className as keyof typeof CLASS_HIT_DICE] || 8
  const prof = calcProfBonus(to)
  const prevProf = calcProfBonus(from)
  const profChanged = prof !== prevProf
  const levelFeatures = (cls?.features || []).filter((f: Any) => f.level === to)
  const classSource = char.classSource || (cls?.source || "")
  const subs = (cls?.subclasses || []).filter((s: Any) => s.classSource === classSource || s.source === classSource)
  const hasSubclass = Boolean(char.subclass)
  const showSubclassPicker = !hasSubclass && subs.length > 0 && to >= 3

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-fg mb-2">Nível {to}</h2>
        <p className="text-xs text-muted mb-6">Você passou do nível {from} para o nível {to}. Confira o que ganhou.</p>

        <div className="space-y-3 mb-6">
          <div className="border border-white/10 rounded p-3 bg-white/5">
            <div className="flex justify-between text-sm"><span>Dado de vida</span><span>d{hd}</span></div>
            <div className="flex justify-between text-sm mt-1"><span>PV ganhos (média)</span><span>{Math.ceil(hd / 2) + 1 + calcMod(totalScore(char, "con"))}</span></div>
            {profChanged && <div className="flex justify-between text-sm mt-1"><span>Bônus de proficiência</span><span>{signed(prof)}</span></div>}
          </div>

          {levelFeatures.length > 0 && (
            <div>
              <p className="text-xs text-muted mb-2">Características da classe neste nível:</p>
              <div className="space-y-1">
                {levelFeatures.map((f: Any, i: number) => (
                  <details key={i} className="text-sm border border-white/10 rounded bg-white/5">
                    <summary className="cursor-pointer py-1 px-2 text-fg">{f.name}</summary>
                    <div className="mt-1 text-xs text-muted whitespace-pre-wrap">{entryText(f.entries) || ""}</div>
                  </details>
                ))}
              </div>
            </div>
          )}

          {showSubclassPicker && (
            <div>
              <p className="text-xs text-muted mb-2">Escolha sua subclasse:</p>
              <div className="space-y-1">
                {subs.map((s: Any) => (
                  <button key={keyOf(s)} type="button" className="w-full text-left border border-white/10 rounded px-3 py-2 bg-card text-sm hover:bg-white/10 text-fg"
                    onClick={() => { onChooseSubclass(s); onClose() }}>
                    {s.name} <span className="text-xs text-muted">[{s.source || "?"}]</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>Fechar</Button>
        </div>
      </div>
    </div>
  )
}


export function CharacterSheetPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [char, setChar] = useState<Any | null>(null)
  const [tab, setTab] = useState("Combate")
  const [rollHistory, setRollHistory] = useState<string[]>([])
  const [editOpen, setEditOpen] = useState<{ field: string; label: string; kind: string } | null>(null)
  const [levelPopup, setLevelPopup] = useState<{ from: number; to: number } | null>(null)
  const [editWorking, setEditWorking] = useState("")
  const [editProf, setEditProf] = useState(false)
  const [editExp, setEditExp] = useState(false)
  const classes = useLoad(loadClasses)

  const PT_TO_KEY: Record<string, string> = {}
  Object.entries(SKILL_KEY_TO_PT).forEach(([k, v]) => { PT_TO_KEY[v] = k })

  useEffect(() => {
    const c = id ? CharactersStore.getById(id) : null
    if (!c) { navigate("/characters"); return }
    ensureDefaultUnarmed(c)
    setChar(c)
  }, [id, navigate])

  if (!char) return null

  const update: Update = (patch) => {
    const next = { ...char, ...patch }
    CharactersStore.save(next)
    setChar(next)
  }

  const level = char.level || 1
  const prof = calcProfBonus(level)
  const mod = (a: string) => Number(calcMod(totalScore(char, a)))
  const hpMax = hitPoints(char.className as keyof typeof CLASS_HIT_DICE, level, totalScore(char, "con"))
  const hp = Math.min(char.hp?.current ?? hpMax, hpMax)
  const saves: string[] = CLASS_SAVES[char.className as keyof typeof CLASS_SAVES] || []
  const manualEdits: Record<string, any> = char.manualEdits || {}
  const cls = classes.value?.find((c: Any) => c.name === char.className && (!char.classSource || c.source === char.classSource))
  const tabs = TABS.filter((t) => t !== "Magias" || isAnyCaster(char))

  const profSkills: string[] = char.proficiencies || []
  const expertSkills: string[] = char.skillExpertise || []
  const isProf = (skill: string) => profSkills.some((p: string) => SKILL_KEY_TO_PT[p] === skill)
  const isExpert = (skill: string) => expertSkills.some((p: string) => SKILL_KEY_TO_PT[p] === skill)
  const skillTotal = (s: { name: string; abil: string }) => mod(s.abil) + ((isProf(s.name) ? prof : 0) + (isExpert(s.name) ? prof : 0))
  const skillKey = (s: { name: string }) => PT_TO_KEY[s.name] || s.name

  const rollDice = (label: string, total: number) => {
    const roll = Math.floor(Math.random() * 20) + 1
    const result = roll + total
    const sign = total >= 0 ? "+" : ""
    setRollHistory((prev) => [`${label}: d20 ${roll} ${sign}${total} = ${result}`, ...prev].slice(0, 10))
  }

  const openEdit = (field: string, label: string, value: any, kind: "value" | "skill" = "value") => {
    setEditWorking(String(value ?? ""))
    setEditProf(isProf(label))
    setEditExp(isExpert(label))
    setEditOpen({ field, label, kind })
  }

  const saveEdit = () => {
    if (!editOpen) return
    const { field, kind, label } = editOpen
    let patch: Any = { manualEdits: { ...manualEdits, [field]: editWorking } }
    if (kind === "skill") {
      const engKey = skillKey({ name: label })
      const nextProf = editProf ? ([...new Set([...profSkills, engKey])] as string[]) : profSkills.filter((p) => p !== engKey)
      const nextExp = editExp ? ([...new Set([...expertSkills, engKey])] as string[]) : expertSkills.filter((p) => p !== engKey)
      patch = { ...patch, proficiencies: nextProf, skillExpertise: nextExp }
    }
    update(patch)
    setEditOpen(null)
    setEditWorking("")
  }

  const openLevel = (from: number, to: number) => { setLevelPopup({ from, to }) }
  const chooseSubclass = (sub: Any) => {
    update({ subclass: sub.name, subclassSource: sub.source })
    setLevelPopup(null)
  }

  const tabsEl = tabs.map((t) => (
    <button key={t} type="button" className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-accent text-white' : 'bg-white/5 text-fg hover:bg-white/10'}`} onClick={() => setTab(t)}>{t}</button>
  ))

  const disp = (field: string, computed: ReactNode) => ({
    value: manualEdits[field] !== undefined ? manualEdits[field] : computed,
    edited: manualEdits[field] !== undefined,
  })

  return (
    <div className="p-4 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={() => navigate("/characters")}>Voltar</Button>
        <h1 className="text-xl font-bold text-fg">{char.name}</h1>
      </div>

      <div className="border border-white/10 rounded-lg p-3 bg-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-muted">Histórico de rolagens</span>
          <Button size="sm" variant="outline" onClick={() => setRollHistory([])}>Limpar</Button>
        </div>
        <div className="flex flex-wrap gap-1 text-xs">
          {rollHistory.map((r, i) => (
            <span key={i} className="px-2 py-1 rounded bg-white/10 border border-white/5">{r}</span>
          ))}
          {rollHistory.length === 0 && <span className="text-muted text-xs">Sem rolagens ainda</span>}
        </div>
      </div>

      <div className="flex items-center gap-4 p-3 border border-white/10 rounded-lg bg-white/5">
        <span className="text-sm font-bold text-fg">Nível: {level}</span>
        <Button size="sm" variant="outline" disabled={level <= 1} onClick={() => openLevel(level, level - 1)}>-</Button>
        <Button size="sm" variant="primary" onClick={() => openLevel(level, level + 1)}>+</Button>
      </div>

      <div className="flex gap-2">{tabsEl}</div>

      {tab === "Combate" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="CA" {...disp("ac", armorClass(char))} editable onLongPress={() => openEdit("ac", "CA", armorClass(char))} />
            <Stat label="Iniciativa" {...disp("init", signed(mod("dex")))} editable onLongPress={() => openEdit("init", "Iniciativa", signed(mod("dex")))} />
            <Stat label="PV" {...disp("hp", `${hp}/${hpMax}`)} editable onLongPress={() => openEdit("hp", "PV", `${hp}/${hpMax}`)} />
          </div>
          <div className="flex justify-center gap-2">
            {[-5, -1, 1, 5].map((d) => (
              <Button key={d} variant="outline" onClick={() => update({ hp: { ...char.hp, max: hpMax, current: Math.max(0, Math.min(hpMax, hp + d)) } })}>{signed(d)} PV</Button>
            ))}
          </div>
          <Button variant="outline" onClick={() => update({ hp: { max: hpMax, current: hpMax, temp: 0 }, spellSlotsUsed: {} })}>Descanso longo</Button>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
            {ABILITY_ABVS.map((a) => (
              <Stat key={a} label={`Salv. ${ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}${saves.includes(a) ? " ★" : ""}`}
                {...disp(`save_${a}`, signed(mod(a) + (saves.includes(a) ? prof : 0)))}
                editable onLongPress={() => openEdit(`save_${a}`, `Salv. ${ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}`, signed(mod(a) + (saves.includes(a) ? prof : 0)))} />
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
            {ABILITY_ABVS.map((a) => (
              <Stat key={a} label={ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}
                {...disp(`attr_${a}`, totalScore(char, a))}
                editable onLongPress={() => openEdit(`attr_${a}`, ABILITY_SHORT[a as keyof typeof ABILITY_SHORT], totalScore(char, a))} />
            ))}
          </div>
        </div>
      )}

      {tab === "Resumo" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            <Stat label="Antecedente" value={char.background || "Nenhum"} />
            <Stat label="Alinhamento" value={char.alignment || "Neutro"} />
            <Stat label="Jogador" value={char.playerName || "Não informado"} />
            <Stat label="Idiomas" value={(char.languages || []).join(", ") || "Nenhum"} />
            <Stat label="Dado de vida" value={`${level}d${CLASS_HIT_DICE[char.className as keyof typeof CLASS_HIT_DICE] || 8}`} />
            <Stat label="Percepção passiva" value={10 + skillTotal({ name: "Percepção", abil: "wis" })} />
          </div>
        </div>
      )}

      {tab === "Perícias" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {SKILLS.map((s) => {
              const total = skillTotal(s)
              const field = `skill_${skillKey(s)}`
              const d = disp(field, total)
              return (
                <Stat key={s.name} label={`${(isProf(s.name) ? "★ " : "")}${isExpert(s.name) ? "(exp) " : ""}${s.name}`}
                  {...d} editable
                  onTap={() => rollDice(s.name, Number(d.value))}
                  onLongPress={() => openEdit(field, s.name, total, "skill")} />
              )
            })}
          </div>
        </div>
      )}

      {tab === "Magias" && isAnyCaster(char) && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {(spellSlots(char.className, level) || []).map((total: number, i: number) => (
              <Stat key={i} label={`Círculo ${i + 1}`} value={`${Number(char.spellSlotsUsed?.[i + 1]) || 0}/${Number(total) || 0}`} />
            ))}
          </div>
        </div>
      )}
      {tab === "Características" && <div className="p-3 border border-white/10 rounded-lg bg-white/5">{entryText(cls?.features) || "Sem características."}</div>}
      {tab === "Equipamento" && <div className="p-3 border border-white/10 rounded-lg bg-white/5">{entryText(char.inventory) || "Sem equipamento."}</div>}
      {tab === "Notas" && (
        <div className="space-y-3">
          {[[ "personality", "Personalidade" ], [ "ideals", "Ideais" ], [ "bonds", "Vínculos" ], [ "flaws", "Defeitos" ], [ "notes", "Notas" ]].map(([key, label]) => (
            <label key={key} className="block text-sm text-fg">{label}
              <textarea className={FIELD} rows={3} value={char[key] || ""} onChange={(e) => update({ [key]: e.target.value })} />
            </label>
          ))}
        </div>
      )}

      {levelPopup && (
        <LevelPopup open={levelPopup} onClose={() => setLevelPopup(null)} char={char} cls={cls} onChooseSubclass={chooseSubclass} />
      )}

      {editOpen && (
        <EditPopup open={editOpen} onClose={() => setEditOpen(null)} onSave={saveEdit}
          working={editWorking} prof={editProf} exp={editExp}
          setWorking={setEditWorking} setProf={setEditProf} setExp={setEditExp} />
      )}
    </div>
  )
}
