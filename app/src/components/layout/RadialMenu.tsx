import { useEffect, useState, type CSSProperties } from "react"
import { Link } from "react-router-dom"
import {
  Award, Book, BookOpen, BookUser, Dice5, Scroll, Search, Shield, ShieldAlert, Skull, Sparkles,
  Star, Sword, Users, Wand2, ShieldCheck, Flame as FlameIcon, Book as BookIcon, type LucideIcon,
} from "lucide-react"
import "../../radial.css"

type Entry = [label: string, path: string | null, icon: LucideIcon]

const MENU: { label: string; icon: LucideIcon; links: Entry[] }[] = [
  {
    label: "Jogador", icon: Users, links: [
      ["Classes", "/classes", Wand2],
      ["Raças", "/races", Users],
      ["Antecedentes", "/backgrounds", Scroll],
      ["Talentos", "/feats", Award],
      ["Itens", "/items", Shield],
      ["Magias", "/spells", Sparkles],
      ["Fichas de Personagem", "/characters", BookUser],
    ],
  },
  {
    label: "Regras", icon: Book, links: [
      ["Ações", "/actions", ShieldCheck],
      ["Condições e Doenças", "/conditionsdiseases", Skull],
      ["Regras Variantes", "/variantrules", BookIcon],
      ["Divindades", "/deities", Star],
    ],
  },
  {
    label: "Mestre", icon: FlameIcon, links: [
      ["Bestiário", "/bestiary", ShieldAlert],
      ["Encontros", "/encounters", FlameIcon],
      // Tesouros e Mapas - rotas não implementadas
      ["Tesouros", null, Shield],
      ["Mapas", null, BookOpen],
    ],
  },
  {
    label: "Referências", icon: BookOpen, links: [
      ["Magias", "/spells", Sparkles],
      ["Itens", "/items", Shield],
      ["Busca", "/search", Search],
      ["Gerador de Nomes", "/names", Dice5],
    ],
  },
  {
    label: "Ferramentas", icon: Sword, links: [
      ["Gerador de Nomes", "/names", Dice5],
      ["Busca Global", "/search", Search],
      // Calculadora e Iniciativa - rotas não implementadas
      ["Calculadora", null, Shield],
      ["Iniciativa", null, ShieldAlert],
    ],
  },
  {
    label: "Configurações", icon: ShieldCheck, links: [
      // Configurações - rota não implementada
      ["Tema", null, ShieldCheck],
      ["Idioma", null, BookIcon],
      ["Dados", null, Dice5],
      ["Sobre", null, Shield],
    ],
  },
]

export function RadialMenu() {
  const [open, setOpen] = useState<string | null>(null)
  const panel = MENU.find((m) => m.label === open)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null) }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="orbit" aria-label="Menu principal">
      <div className="orbit-hub">
        <Dice5 />
        projeto-dnd
        <Link className="orbit-fichas" to="/characters">fichas</Link>
      </div>

      {MENU.map((m, i) => (
        <button key={m.label} type="button" className="orbit-item" aria-expanded={open === m.label}
          style={{ "--a": `${(i * 360) / MENU.length}deg` } as CSSProperties} onClick={() => setOpen(m.label)}>
          <m.icon />
          {m.label}
        </button>
      ))}

      {panel && (
        <>
          <div className="orbit-dim" onClick={() => setOpen(null)} />
          <div className="orbit-panel" role="dialog" aria-label={panel.label}>
            <div className="orbit-title">{panel.label}</div>
            <div className="orbit-grid">
              {panel.links.map(([label, path, Icon]) => (
                <div key={label} className="orbit-link-wrapper">
                  {path ? (
                    <Link key={label} className="orbit-link" to={path}><Icon /> {label}</Link>
                  ) : (
                    <button key={label} className="orbit-link orbit-disabled" disabled><Icon /> {label}</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default RadialMenu
