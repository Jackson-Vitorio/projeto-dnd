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
import { EquipmentPopup } from "@/components/characters/sheet/components/EquipmentPopup"
import { CurrencyPopup } from "@/components/characters/sheet/components/CurrencyPopup"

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

  /* ---------- estado de equipamentos ---------- */
  const [armors, setArmors] = useState<Any[]>(char?.armors || [])
  const [shields, setShields] = useState<Any[]>(char?.shields || [])
  const [weapons, setWeapons] = useState<Any[]>(char?.weapons || [])
  const [weaponPopup, setWeaponPopup] = useState<{ index: number; item: Any } | null>(null)
  const [armorPopup, setArmorPopup] = useState<{ index: number; item: Any } | null>(null)
  const [shieldPopup, setShieldPopup] = useState<{ index: number; item: Any } | null>(null)
  const [itemPopup, setItemPopup] = useState<{ index: number; item: Any } | null>(null)
  const [currencyPopup, setCurrencyPopup] = useState(false)
  const [weaponWorking, setWeaponWorking] = useState<Any>({})
  const [armorWorking, setArmorWorking] = useState<Any>({})
  const [shieldWorking, setShieldWorking] = useState<Any>({})
  const [itemWorking, setItemWorking] = useState<Any>({})
  const [weaponEquipped, setWeaponEquipped] = useState(false)
  const [armorEquipped, setArmorEquipped] = useState(false)
  const [shieldEquipped, setShieldEquipped] = useState(false)
  const [itemEquipped, setItemEquipped] = useState(false)
  const [currencyWorking, setCurrencyWorking] = useState({ pp: 0, gp: 0, sp: 0, cp: 0 })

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

  /* ---------- handlers de equipamento ---------- */
  const openArmorPopup = (index: number, item?: Any) => {
    setArmorWorking(item ?? { name: "", ac: 10, type: "", equipped: false })
    setArmorEquipped(!!item?.equipped)
    setArmorPopup({ index, item: item ?? { name: "", ac: 10, type: "", equipped: false } })
  }
  const saveArmor = (patch: Any) => {
    const next = [...armors]
    if (patch.index === -1) next.push(patch.item)
    else next[patch.index] = patch.item
    setArmors(next)
    update({ armors: next })
    setArmorPopup(null)
  }
  const deleteArmor = (index: number) => {
    const next = armors.filter((_: Any, i: number) => i !== index)
    setArmors(next)
    update({ armors: next })
    setArmorPopup(null)
  }

  const openShieldPopup = (index: number, item?: Any) => {
    setShieldWorking(item ?? { name: "", ac: 2, equipped: false })
    setShieldEquipped(!!item?.equipped)
    setShieldPopup({ index, item: item ?? { name: "", ac: 2, equipped: false } })
  }
  const saveShield = (patch: Any) => {
    const next = [...shields]
    if (patch.index === -1) next.push(patch.item)
    else next[patch.index] = patch.item
    setShields(next)
    update({ shields: next })
    setShieldPopup(null)
  }
  const deleteShield = (index: number) => {
    const next = shields.filter((_: Any, i: number) => i !== index)
    setShields(next)
    update({ shields: next })
    setShieldPopup(null)
  }

  const openWeaponPopup = (index: number, item?: Any) => {
    setWeaponWorking(item ?? { name: "", dmg1: "1d6", dmgType: "Contundente", modifier: "str", equipped: false })
    setWeaponEquipped(!!item?.equipped)
    setWeaponPopup({ index, item: item ?? { name: "", dmg1: "1d6", dmgType: "Contundente", modifier: "str", equipped: false } })
  }
  const saveWeapon = (patch: Any) => {
    const next = [...weapons]
    if (patch.index === -1) next.push(patch.item)
    else next[patch.index] = patch.item
    setWeapons(next)
    update({ weapons: next })
    setWeaponPopup(null)
  }
  const deleteWeapon = (index: number) => {
    const next = weapons.filter((_: Any, i: number) => i !== index)
    setWeapons(next)
    update({ weapons: next })
    setWeaponPopup(null)
  }

  const openItemPopup = (index: number, item?: Any) => {
    setItemWorking(item ?? { name: "", quantity: 1, equipped: false })
    setItemEquipped(!!item?.equipped)
    setItemPopup({ index, item: item ?? { name: "", quantity: 1, equipped: false } })
  }
  const saveItem = (patch: Any) => {
    const next = [...(char.items || [])]
    if (patch.index === -1) next.push(patch.item)
    else next[patch.index] = patch.item
    update({ items: next })
    setItemPopup(null)
  }
  const deleteItem = (index: number) => {
    const next = (char.items || []).filter((_: Any, i: number) => i !== index)
    update({ items: next })
    setItemPopup(null)
  }

  const openCurrencyPopup = () => {
    setCurrencyWorking({ ...(char.currency || { pp: 0, gp: 0, sp: 0, cp: 0 }) })
    setCurrencyPopup(true)
  }
  const saveCurrency = (currency: { pp: number; gp: number; sp: number; cp: number }) => {
    update({ currency })
    setCurrencyPopup(false)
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
      {tab === "Características" && (
        <div className="space-y-3">
          {[
            { label: "Classe", entries: cls?.features },
            { label: "Subclasse", entries: char.subclass ? (cls?.subclassFeatures || []).filter((f: Any) => f.subclass === char.subclass) : [] },
          ].filter(({ entries }) => entries?.length).map(({ label, entries }, i) => (
            <details key={i} className="border border-white/10 rounded bg-white/5">
              <summary className="cursor-pointer py-1 px-2 text-fg font-medium">{label}</summary>
              <div className="mt-1 text-xs text-muted whitespace-pre-wrap p-3">{entryText(entries) || ""}</div>
            </details>
          ))}
          {char.race && (
            <details className="border border-white/10 rounded bg-white/5">
              <summary className="cursor-pointer py-1 px-2 text-fg font-medium">Raça</summary>
              <div className="mt-1 text-xs text-muted whitespace-pre-wrap p-3">{entryText(char.race.entries) || "Sem características raciais."}</div>
            </details>
          )}
          {char.background && (
            <details className="border border-white/10 rounded bg-white/5">
              <summary className="cursor-pointer py-1 px-2 text-fg font-medium">Antecedente</summary>
              <div className="mt-1 text-xs text-muted whitespace-pre-wrap p-3">{entryText(char.background.entries) || "Sem características de antecedente."}</div>
            </details>
          )}
        </div>
      )}
      {tab === "Equipamento" && (
        <div className="space-y-4">
          {/* Armaduras */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
                <span className="w-5 h-5 bg-yellow-500/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                </span>
                Armaduras
              </h2>
              <Button size="sm" onClick={() => openArmorPopup(-1)}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
            {armors.length > 0 ? (
              <div className="space-y-2">
                {armors.map((armor, i) => (
                  <Pressable key={i} onLongPress={() => openArmorPopup(i, armor)} className="border border-white/10 rounded-lg p-3 bg-white/5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-fg">{armor.name}</p>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                          <span>CA: <span className="font-mono text-fg">{armor.ac}</span></span>
                          <span>Tipo: {armor.type}</span>
                          {armor.source && <span>Fonte: {armor.source}</span>}
                          {armor.page && <span>p. {armor.page}</span>}
                          {armor.weight && <span>{armor.weight} lb</span>}
                          {armor.cost && <span>{armor.cost}</span>}
                        </div>
                      </div>
                      {armor.equipped && (
                        <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30">Equipado</span>
                      )}
                    </div>
                  </Pressable>
                ))}
              </div>
            ) : (
              <div className="p-3 border border-white/10 rounded-lg bg-white/5 text-xs text-muted text-center">Nenhuma armadura equipada.</div>
            )}
          </section>

          {/* Escudos */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
                <span className="w-5 h-5 bg-blue-500/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </span>
                Escudos
              </h2>
              <Button size="sm" onClick={() => openShieldPopup(-1)}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
            {shields.length > 0 ? (
              <div className="space-y-2">
                {shields.map((shield, i) => (
                  <Pressable key={i} onLongPress={() => openShieldPopup(i, shield)} className="border border-white/10 rounded-lg p-3 bg-white/5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-fg">{shield.name}</p>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                          <span>CA: <span className="font-mono text-fg">+{shield.ac}</span></span>
                          {shield.source && <span>Fonte: {shield.source}</span>}
                          {shield.page && <span>p. {shield.page}</span>}
                          {shield.weight && <span>{shield.weight} lb</span>}
                          {shield.cost && <span>{shield.cost}</span>}
                        </div>
                      </div>
                      {shield.equipped && (
                        <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30">Equipado</span>
                      )}
                    </div>
                  </Pressable>
                ))}
              </div>
            ) : (
              <div className="p-3 border border-white/10 rounded-lg bg-white/5 text-xs text-muted text-center">Nenhum escudo equipado.</div>
            )}
          </section>

          {/* Armas */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
                <span className="w-5 h-5 bg-red-500/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </span>
                Armas
              </h2>
              <Button size="sm" onClick={() => openWeaponPopup(-1)}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
            {weapons.length > 0 ? (
              <div className="space-y-2">
                {weapons.map((weapon, i) => (
                  <Pressable key={i} onLongPress={() => openWeaponPopup(i, weapon)} className="border border-white/10 rounded-lg p-3 bg-white/5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-fg">{weapon.name}</p>
                          <span className="text-xs text-muted">{weapon.dmg1}</span>
                          <span className="text-xs text-muted">{weapon.dmgType}</span>
                          <span className="text-xs text-muted">{weapon.modifier || "str"}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                          {weapon.source && <span>Fonte: {weapon.source}</span>}
                          {weapon.page && <span>p. {weapon.page}</span>}
                          {weapon.weight && <span>{weapon.weight} lb</span>}
                          {weapon.cost && <span>{weapon.cost}</span>}
                        </div>
                      </div>
                      {weapon.equipped && (
                        <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30">Equipado</span>
                      )}
                    </div>
                  </Pressable>
                ))}
              </div>
            ) : (
              <div className="p-3 border border-white/10 rounded-lg bg-white/5 text-xs text-muted text-center">Nenhuma arma equipada.</div>
            )}
          </section>

          {/* Inventário geral (itens diversos) */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
                <span className="w-5 h-5 bg-purple-500/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                </span>
                Itens
              </h2>
              <Button size="sm" onClick={() => openItemPopup(-1)}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
            {(char.items && char.items.length > 0) ? (
              <div className="space-y-2">
                {char.items.map((item: Any, i: number) => (
                  <Pressable key={i} onLongPress={() => openItemPopup(i, item)} className="border border-white/10 rounded-lg p-3 bg-white/5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-fg">{item.name}</p>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                          {item.quantity && <span>Qtd: {item.quantity}</span>}
                          {item.weight && <span>{item.weight} lb</span>}
                          {item.cost && <span>{item.cost}</span>}
                          {item.source && <span>Fonte: {item.source}</span>}
                        </div>
                      </div>
                      {item.equipped && (
                        <span className="px-2 py-0.5 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30">Equipado</span>
                      )}
                    </div>
                  </Pressable>
                ))}
              </div>
            ) : (
              <div className="p-3 border border-white/10 rounded-lg bg-white/5 text-xs text-muted text-center">Nenhum item.</div>
            )}
          </section>

          {/* Moedas */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
                <span className="w-5 h-5 bg-yellow-500/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" /></svg>
                </span>
                Moedas
              </h2>
              <Button size="sm" onClick={openCurrencyPopup}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
            <div className="flex flex-wrap gap-4">
              {[
                { key: "pp", label: "PP", icon: "🥇" },
                { key: "gp", label: "PO", icon: "🟡" },
                { key: "sp", label: "PS", icon: "⚪" },
                { key: "cp", label: "PC", icon: "🟤" },
              ].map((c) => (
                <Pressable key={c.key} onLongPress={openCurrencyPopup} className="flex items-center gap-2 px-3 py-2 border border-white/10 rounded-lg bg-white/5">
                  <span className="text-lg">{c.icon}</span>
                  <div>
                    <p className="text-xs text-muted">{c.label}</p>
                    <p className="font-mono font-bold text-fg">{char.currency?.[c.key] || 0}</p>
                  </div>
                </Pressable>
              ))}
            </div>
          </section>
        </div>
      )}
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

      {/* Equipment Popups */}
      {weaponPopup && (
        <EquipmentPopup
          open={weaponPopup}
          onClose={() => setWeaponPopup(null)}
          onSave={saveWeapon}
          onDelete={() => deleteWeapon(weaponPopup.index)}
          itemType="weapon"
          itemsData={weapons}
          working={weaponWorking}
          setWorking={setWeaponWorking}
          equipped={weaponEquipped}
          setEquipped={setWeaponEquipped}
        />
      )}

      {armorPopup && (
        <EquipmentPopup
          open={armorPopup}
          onClose={() => setArmorPopup(null)}
          onSave={saveArmor}
          onDelete={() => deleteArmor(armorPopup.index)}
          itemType="armor"
          itemsData={armors}
          working={armorWorking}
          setWorking={setArmorWorking}
          equipped={armorEquipped}
          setEquipped={setArmorEquipped}
        />
      )}

      {shieldPopup && (
        <EquipmentPopup
          open={shieldPopup}
          onClose={() => setShieldPopup(null)}
          onSave={saveShield}
          onDelete={() => deleteShield(shieldPopup.index)}
          itemType="shield"
          itemsData={shields}
          working={shieldWorking}
          setWorking={setShieldWorking}
          equipped={shieldEquipped}
          setEquipped={setShieldEquipped}
        />
      )}

      {itemPopup && (
        <EquipmentPopup
          open={itemPopup}
          onClose={() => setItemPopup(null)}
          onSave={saveItem}
          onDelete={() => deleteItem(itemPopup.index)}
          itemType="item"
          itemsData={char.items || []}
          working={itemWorking}
          setWorking={setItemWorking}
          equipped={itemEquipped}
          setEquipped={setItemEquipped}
        />
      )}

      {currencyPopup && (
        <CurrencyPopup
          open={currencyPopup}
          onClose={() => setCurrencyPopup(false)}
          onSave={saveCurrency}
          working={currencyWorking}
          setWorking={setCurrencyWorking}
        />
      )}
    </div>
  )
}
