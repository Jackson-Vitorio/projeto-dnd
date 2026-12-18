import { Button } from "@/components/ui/button"

import { CLASS_HIT_DICE, SUBCLASS_LEVELS, calcMod, calcProfBonus } from "@/data/characters/constants"
import { entryText, keyOf, totalScore } from "@/data/characters/compendium"

type Any = Record<string, any>

const signed = (n: number) => (n >= 0 ? `+${n}` : String(n))

interface LevelPopupProps {
  open: { from: number; to: number } | null
  onClose: () => void
  char: Any
  cls: Any | null | undefined
  onChooseSubclass: (sub: Any) => void
}

export function LevelPopup({ open, onClose, char, cls, onChooseSubclass }: LevelPopupProps) {
  if (!open) return null
  const { from, to } = open
  const hd = CLASS_HIT_DICE[char.className as keyof typeof CLASS_HIT_DICE] || 8
  const prof = calcProfBonus(to)
  const prevProf = calcProfBonus(from)
  const profChanged = prof !== prevProf
  const conMod = calcMod(totalScore(char, "con"))
  const levelFeatures = (cls?.features || []).filter((f: Any) => f.level === to)
  const classSource = char.classSource || (cls?.source || "")
  const subs = (cls?.subclasses || []).filter((s: Any) => s.classSource === classSource || s.source === classSource)
  const hasSubclass = Boolean(char.subclass)
  const showSubclassPicker = !hasSubclass && subs.length > 0 && to >= (SUBCLASS_LEVELS[char.className as keyof typeof SUBCLASS_LEVELS] || 3)

  // ASI em níveis 4, 8, 12, 16, 19
  const asiLevels = [4, 8, 12, 16, 19]
  const hasASI = asiLevels.includes(to)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-fg mb-2">Nível {to}</h2>
        <p className="text-xs text-muted mb-6">Você passou do nível {from} para o nível {to}. Confira o que ganhou.</p>

        <div className="space-y-3 mb-6">
          <div className="border border-white/10 rounded p-3 bg-white/5">
            <div className="flex justify-between text-sm"><span>Dado de vida</span><span>d{hd}</span></div>
            <div className="flex justify-between text-sm mt-1"><span>PV ganhos (média)</span><span>{Math.ceil(hd / 2) + 1 + conMod}</span></div>
            {profChanged && <div className="flex justify-between text-sm mt-1"><span>Bônus de proficiência</span><span>{signed(prof)}</span></div>}
            {hasASI && <div className="flex justify-between text-sm mt-1"><span>Aumento de atributo</span><span>+2 (ou 1 talento)</span></div>}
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