import { useEffect, useState, type ReactNode } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { CharactersStore } from "@/data/characters/store"
import {
  ABILITY_ABVS, ABILITY_SHORT, CLASS_HIT_DICE, CLASS_SAVES, SKILLS, SKILL_KEY_TO_PT,
  calcMod, calcProfBonus, ensureDefaultUnarmed, isAnyCaster,
} from "@/data/characters/constants"
import {
  armorClass, entryText, hitPoints, loadClasses, spellSlots, totalScore, useLoad,
} from "@/data/characters/compendium"
import { Button } from "@/components/ui/button"

// Componentes extraídos
import { Pressable } from "./sheet/components/Pressable"
import { Stat } from "./sheet/components/Stat"
import { EditPopup } from "./sheet/components/EditPopup"
import { EquipmentPopup, type EquipmentItem } from "./sheet/components/EquipmentPopup"
import { CurrencyPopup } from "./sheet/components/CurrencyPopup"
import { LevelPopup } from "./sheet/components/LevelPopup"
import { RollResultPopup } from "./sheet/components/RollResultPopup"
import { SubTabs } from "./sheet/components/SubTabs"

type Any = Record<string, any>
type Update = (patch: Any) => void

const TABS = ["Combate", "Resumo", "Perícias", "Magias", "Características", "Equipamento", "Notas"]

// Tipos para equipamento estruturado
interface ArmorItem extends EquipmentItem {
  name: string
  ac: number
  type: string
  equipped?: boolean
  source?: string
  page?: number
  weight?: number
  cost?: string
}

interface ShieldItem extends EquipmentItem {
  name: string
  ac: number
  equipped?: boolean
  source?: string
  page?: number
  weight?: number
  cost?: string
}

interface WeaponItem extends EquipmentItem {
  name: string
  dmg1: string
  dmgType: string
  modifier?: string
  equipped?: boolean
  isDefault?: boolean
  properties?: string
  source?: string
  page?: number
  weight?: number
  cost?: string
}

const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"
const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))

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
  const [rollResult, setRollResult] = useState<{ label: string; roll: number; total: number; result: number } | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const classes = useLoad(loadClasses)

  // Equipment popups state
  const [weaponPopup, setWeaponPopup] = useState<{ index: number; item: EquipmentItem } | null>(null)
  const [weaponWorking, setWeaponWorking] = useState<WeaponItem>({ name: '', dmg1: '', dmgType: '', modifier: 'str', properties: '', weight: 0, cost: '', source: '', page: 0 })
  const [weaponEquipped, setWeaponEquipped] = useState(false)

  const [armorPopup, setArmorPopup] = useState<{ index: number; item: EquipmentItem } | null>(null)
  const [armorWorking, setArmorWorking] = useState<ArmorItem>({ name: '', ac: 10, type: '', stealth: false, str: 0, weight: 0, cost: '', source: '', page: 0 })
  const [armorEquipped, setArmorEquipped] = useState(false)

  const [shieldPopup, setShieldPopup] = useState<{ index: number; item: EquipmentItem } | null>(null)
  const [shieldWorking, setShieldWorking] = useState<ShieldItem>({ name: '', ac: 2, weight: 0, cost: '', source: '', page: 0 })
  const [shieldEquipped, setShieldEquipped] = useState(false)

  const [itemPopup, setItemPopup] = useState<{ index: number; item: EquipmentItem } | null>(null)
  const [itemWorking, setItemWorking] = useState<EquipmentItem>({ name: '', quantity: 1, weight: 0, cost: '', source: '' })
  const [itemEquipped, setItemEquipped] = useState(false)

  const [currencyPopup, setCurrencyPopup] = useState(false)
  const [currencyWorking, setCurrencyWorking] = useState({ pp: 0, gp: 0, sp: 0, cp: 0 })

  const PT_TO_KEY: Record<string, string> = {}
  Object.entries(SKILL_KEY_TO_PT).forEach(([k, v]) => { PT_TO_KEY[v] = k })

  useEffect(() => {
    const c = id ? CharactersStore.getById(id) : null
    if (!c) {
      setLoadError("Personagem não encontrado")
      setChar(null)
      return
    }
    try {
      ensureDefaultUnarmed(c)
      setChar(c)
      setLoadError(null)
    } catch (e) {
      setLoadError("Erro ao carregar personagem: " + String(e))
      setChar(null)
    }
  }, [id])

  if (loadError) {
    return (
      <div className="p-4 max-w-5xl mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center">
        <div className="bg-card border border-red-500/30 rounded-xl p-6 max-w-md">
          <h2 className="text-lg font-bold text-red-400 mb-2">Erro ao carregar ficha</h2>
          <p className="text-sm text-muted mb-4">{loadError}</p>
          <Button onClick={() => navigate("/characters")}>Voltar à lista</Button>
        </div>
      </div>
    )
  }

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
    setRollResult({ label, roll, total, result })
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

  // Equipment popup handlers
  const openWeaponPopup = (index: number, item?: WeaponItem) => {
    if (item) {
      setWeaponWorking(item)
      setWeaponEquipped(!!item.equipped)
    } else {
      setWeaponWorking({ name: '', dmg1: '', dmgType: '', modifier: 'str', properties: '', weight: 0, cost: '', source: '', page: 0 })
      setWeaponEquipped(false)
    }
    setWeaponPopup({ index, item: item || { name: '' } })
  }

  const saveWeapon = (patch: Any) => {
    const data = patch as { index: number; item: WeaponItem; itemType: string }
    const weapons = [...(char.weapons || [])]
    if (data.index === -1) {
      weapons.push(data.item)
    } else {
      weapons[data.index] = data.item
    }
    update({ weapons })
    setWeaponPopup(null)
  }

  const deleteWeapon = (index: number) => {
    const weapons = [...(char.weapons || [])]
    weapons.splice(index, 1)
    update({ weapons })
    setWeaponPopup(null)
  }

  const openArmorPopup = (index: number, item?: ArmorItem) => {
    if (item) {
      setArmorWorking(item)
      setArmorEquipped(!!item.equipped)
    } else {
      setArmorWorking({ name: '', ac: 10, type: '', stealth: false, str: 0, weight: 0, cost: '', source: '', page: 0 })
      setArmorEquipped(false)
    }
    setArmorPopup({ index, item: item || { name: '' } })
  }

  const saveArmor = (patch: Any) => {
    const data = patch as { index: number; item: ArmorItem; itemType: string }
    const armors = [...(char.armor || [])]
    if (data.index === -1) {
      armors.push(data.item)
    } else {
      armors[data.index] = data.item
    }
    update({ armor: armors })
    setArmorPopup(null)
  }

  const deleteArmor = (index: number) => {
    const armors = [...(char.armor || [])]
    armors.splice(index, 1)
    update({ armor: armors })
    setArmorPopup(null)
  }

  const openShieldPopup = (index: number, item?: ShieldItem) => {
    if (item) {
      setShieldWorking(item)
      setShieldEquipped(!!item.equipped)
    } else {
      setShieldWorking({ name: '', ac: 2, weight: 0, cost: '', source: '', page: 0 })
      setShieldEquipped(false)
    }
    setShieldPopup({ index, item: item || { name: '' } })
  }

  const saveShield = (patch: Any) => {
    const data = patch as { index: number; item: ShieldItem; itemType: string }
    const shields = [...(char.shield || [])]
    if (data.index === -1) {
      shields.push(data.item)
    } else {
      shields[data.index] = data.item
    }
    update({ shield: shields })
    setShieldPopup(null)
  }

  const deleteShield = (index: number) => {
    const shields = [...(char.shield || [])]
    shields.splice(index, 1)
    update({ shield: shields })
    setShieldPopup(null)
  }

  const openItemPopup = (index: number, item?: Any) => {
    if (item) {
      setItemWorking(item as EquipmentItem)
      setItemEquipped(!!item.equipped)
    } else {
      setItemWorking({ name: '', quantity: 1, weight: 0, cost: '', source: '' })
      setItemEquipped(false)
    }
    const equipmentItem: EquipmentItem = item ? item as EquipmentItem : { name: '' }
    setItemPopup({ index, item: equipmentItem })
  }

  const saveItem = (patch: Any) => {
    const data = patch as { index: number; item: EquipmentItem; itemType: string }
    const items = [...(char.items || [])]
    if (data.index === -1) {
      items.push(data.item)
    } else {
      items[data.index] = data.item
    }
    update({ items })
    setItemPopup(null)
  }

  const deleteItem = (index: number) => {
    const items = [...(char.items || [])]
    items.splice(index, 1)
    update({ items })
    setItemPopup(null)
  }

  const openCurrencyPopup = () => {
    setCurrencyWorking(char.currency || { pp: 0, gp: 0, sp: 0, cp: 0 })
    setCurrencyPopup(true)
  }

  const saveCurrency = (currency: { pp: number; gp: number; sp: number; cp: number }) => {
    update({ currency })
    setCurrencyPopup(false)
  }

  const tabsEl = tabs.map((t) => (
    <button key={t} type="button" className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-accent text-white' : 'bg-white/5 text-fg hover:bg-white/10'}`} onClick={() => setTab(t)}>{t}</button>
  ))

  const disp = (field: string, computed: ReactNode) => ({
    value: manualEdits[field] !== undefined ? manualEdits[field] : computed,
    edited: manualEdits[field] !== undefined,
  })

  /* Conteúdo de características por subaba */
  const raceEntries = char.race?.entries || []
  const bgEntries = char.background?.entries || []
  const classLvl1Features = (cls?.features || []).filter((f: Any) => f.level === 1)
  const subclassFeatures = char.subclass ? (cls?.subclassFeatures || []).filter((f: Any) => {
    const sfName = String(f.name || "")
    return sfName.includes(char.subclass || "")
  }) : []

  // Preparar equipamentos para a aba Equipamento
  const armors: ArmorItem[] = Array.isArray(char.armor) ? char.armor : char.armor ? [char.armor] : []
  const shields: ShieldItem[] = Array.isArray(char.shield) ? char.shield : char.shield ? [char.shield] : []
  const weapons: WeaponItem[] = Array.isArray(char.weapons) ? char.weapons : char.weapons ? [char.weapons] : []

  return (
    <div className="p-4 max-w-5xl mx-auto min-h-[calc(100vh-4rem)] flex flex-col overflow-hidden">
      {/* Header fixo */}
      <div className="flex flex-col gap-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" onClick={() => navigate("/characters")}>Voltar</Button>
          <h1 className="text-xl font-bold text-fg flex-1 text-center">{char.name}</h1>
          <Button size="sm" variant="outline" onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? "Ocultar" : "Mostrar"} histórico
          </Button>
        </div>

        {showHistory && (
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
        )}

        <div className="flex items-center gap-4 p-3 border border-white/10 rounded-lg bg-white/5">
          <span className="text-sm font-bold text-fg">Nível: {level}</span>
          <Button size="sm" variant="outline" disabled={level <= 1} onClick={() => {
            const next = level - 1
            update({ level: next })
            openLevel(level, next)
          }}>-</Button>
          <Button size="sm" variant="primary" onClick={() => {
            const next = level + 1
            update({ level: next })
            openLevel(level, next)
          }}>+</Button>
        </div>

        {/* Tab bar principal com scroll horizontal */}
        <nav className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide" role="tablist" aria-label="Abas principais da ficha">
          {tabsEl}
        </nav>
      </div>

      {/* Conteúdo das tabs - área scrollável */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-4">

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
                editable
                onTap={() => rollDice(`Salv. ${ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}`, mod(a) + (saves.includes(a) ? prof : 0))}
                onLongPress={() => openEdit(`save_${a}`, `Salv. ${ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}`, signed(mod(a) + (saves.includes(a) ? prof : 0)))} />
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
            {ABILITY_ABVS.map((a) => (
              <Stat key={a} label={ABILITY_SHORT[a as keyof typeof ABILITY_SHORT]}
                {...disp(`attr_${a}`, totalScore(char, a))}
                editable
                onTap={() => rollDice(ABILITY_SHORT[a as keyof typeof ABILITY_SHORT], mod(a))}
                onLongPress={() => openEdit(`attr_${a}`, ABILITY_SHORT[a as keyof typeof ABILITY_SHORT], totalScore(char, a))} />
            ))}
          </div>
        </div>
      )}

      {tab === "Resumo" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            <Stat label="Antecedente" value={char.background?.name || char.background || "Nenhum"} />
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
            {(spellSlots(char.className, level) || []).map((s: any, i: number) => (
              <Stat key={i} label={`Círculo ${i + 1}`} value={`${s.used || 0}/${s.total || 0}`} />
            ))}
          </div>
        </div>
      )}

      {tab === "Características" && (
        <SubTabs items={[
          { label: "Classe", content: (
            <div className="space-y-2">
              {classLvl1Features.length > 0 ? (
                classLvl1Features.map((f: Any, i: number) => (
                  <details key={i} className="text-sm border border-white/10 rounded bg-white/5">
                    <summary className="cursor-pointer py-1 px-2 text-fg">{f.name}</summary>
                    <div className="mt-1 text-xs text-muted whitespace-pre-wrap">{entryText(f.entries) || ""}</div>
                  </details>
                ))
              ) : <p className="text-xs text-muted">Sem características de classe no nível 1.</p>}
            </div>
          ) },
          { label: "Subclasse", content: (
            <div className="space-y-2">
              {char.subclass && subclassFeatures.length > 0 ? (
                subclassFeatures.map((f: Any, i: number) => (
                  <details key={i} className="text-sm border border-white/10 rounded bg-white/5">
                    <summary className="cursor-pointer py-1 px-2 text-fg">{f.name}</summary>
                    <div className="mt-1 text-xs text-muted whitespace-pre-wrap">{entryText(f.entries) || ""}</div>
                  </details>
                ))
              ) : char.subclass ? <p className="text-xs text-muted">Características de {char.subclass} não encontradas.</p> : <p className="text-xs text-muted">Nenhuma subclasse escolhida.</p>}
            </div>
          ) },
          { label: "Raça", content: (
            <div className="space-y-2">
              {raceEntries.length > 0 ? (
                raceEntries.map((e: Any, i: number) => (
                  <details key={i} className="text-sm border border-white/10 rounded bg-white/5">
                    <summary className="cursor-pointer py-1 px-2 text-fg">{e.name || "Característica"}</summary>
                    <div className="mt-1 text-xs text-muted whitespace-pre-wrap">{entryText(e.entries) || ""}</div>
                  </details>
                ))
              ) : <p className="text-xs text-muted">Sem características raciais.</p>}
            </div>
          ) },
          { label: "Antecedente", content: (
            <div className="space-y-2">
              {bgEntries.length > 0 ? (
                bgEntries.map((e: Any, i: number) => (
                  <details key={i} className="text-sm border border-white/10 rounded bg-white/5">
                    <summary className="cursor-pointer py-1 px-2 text-fg">{e.name || "Característica"}</summary>
                    <div className="mt-1 text-xs text-muted whitespace-pre-wrap">{entryText(e.entries) || ""}</div>
                  </details>
                ))
              ) : <p className="text-xs text-muted">Sem características de antecedente.</p>}
            </div>
          ) },
        ]} />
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
                <span className="w-5 h-5 bg-accent/20 rounded flex items-center justify-center">
                  <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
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
                          {weapon.isDefault && <span className="px-1.5 py-0.5 rounded text-xs bg-gray-500/20 text-gray-400 border border-gray-500/30">Padrão</span>}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted">
                          <span>Dano: <span className="font-mono text-fg">{weapon.dmg1}</span> {weapon.dmgType}</span>
                          {weapon.modifier && <span>Mod: {weapon.modifier.toUpperCase()}</span>}
                          {weapon.properties && <span>Prop: {weapon.properties}</span>}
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
                { key: "sp", label: "PP", icon: "⚪" },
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

      {rollResult && (
        <RollResultPopup open={rollResult} onClose={() => setRollResult(null)} />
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
    </div>
  )
}