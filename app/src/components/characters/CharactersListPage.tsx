import { useCallback, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { CharactersStore } from "@/data/characters/characters-store"
import { ABILITY_ABVS, ABILITY_SHORT, calcMod, calcProfBonus } from "@/data/characters/constants"
import { armorClass, hitPoints, totalScore } from "@/data/characters/compendium"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function CharactersListPage() {
  const [chars, setChars] = useState<ReturnType<typeof CharactersStore.getAll>>(CharactersStore.getAll())
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<"name" | "level" | "updated">("name")
  const navigate = useNavigate()

  const filtered = useCallback(() => {
    let result = [...chars]
    const q = search.toLowerCase()
    result = result.filter((c) => c.name?.toLowerCase().includes(q))
    result.sort((a, b) => {
      if (sortBy === "name") return String(a.name).localeCompare(String(b.name), "pt-BR")
      if (sortBy === "level") return Number(b.level || 1) - Number(a.level || 1)
      if (sortBy === "updated") return Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0)
      return 0
    })
    return result
  }, [chars, search, sortBy])

  function handleNew() {
    navigate("/characters/create")
  }

  function handleOpen(char: ReturnType<typeof CharactersStore.getAll>[number]) {
    navigate(`/characters/${char.id}`)
  }

  function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    if (window.confirm("Excluir esta ficha?")) {
      CharactersStore.remove(id)
      setChars(CharactersStore.getAll())
    }
  }

  function handleExport() {
    const json = CharactersStore.export()
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `personagens-dnd-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(file: File) {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const result = CharactersStore.import(e.target?.result as string)
        setChars(CharactersStore.getAll())
        alert(`${result.length} personagem(s) importado(s) com sucesso.`)
      } catch (err) {
        alert("Falha ao importar: " + (err instanceof Error ? err.message : String(err)))
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-fg">Suas Fichas</h1>
          <p className="text-muted">Gerencie seus personagens de D&D 5e</p>
        </div>
        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative w-64 md:w-80">
            <input
              type="text"
              placeholder="Buscar personagens..."
              className="input-bordered w-full pr-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="input-bordered text-sm"
          >
            <option value="name">Nome (A-Z)</option>
            <option value="level">Nível (desc.)</option>
            <option value="updated">Atualizado recentemente</option>
          </select>
          <Button onClick={handleNew}>
            <Plus className="w-4 h-4 mr-2" /> Nova Ficha
          </Button>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={handleExport}>
              Exportar
            </Button>
            <label className="relative overflow-hidden cursor-pointer align-middle">
              <span>Importar</span>
              <input
                type="file"
                accept=".json"
                className="sr-only absolute w-0 h-0"
                onChange={(e) => e.target.files && handleImport(e.target.files[0])}
              />
            </label>
          </div>
        </div>
      </div>

      {filtered().length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <h3 className="text-lg font-medium">Nenhuma ficha encontrada</h3>
          <p className="text-sm">Crie seu primeiro personagem de D&D 5e!</p>
          <Button className="mt-4" onClick={handleNew}>
            <Plus className="w-4 h-4 mr-2" /> Criar Personagem
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered().map((char) => {
            const hpMax = hitPoints(char.className, char.level || 1, totalScore(char, "con"))
            const der = {
              ac: armorClass(char),
              hpMax,
              hp: Math.min(char.hp?.current ?? hpMax, hpMax),
              profBonus: calcProfBonus(char.level || 1),
            }
            return (
              <Card key={char.id} className="cursor-pointer hover:border-fg/30 transition-colors" onClick={() => handleOpen(char)}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold">{char.name || "Sem nome"}</CardTitle>
                  <Badge className="text-xs">Nv. {char.level || 1}</Badge>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-xs text-muted mb-2">
                    {char.race ? char.race.name : "—"} • {char.className || "—"} • {char.background || "—"}
                  </div>
                  <div className="flex gap-2 mb-3">
                    <div className="text-center flex-1">
                      <div className="text-xs font-medium text-fg/70">CA</div>
                      <div className="font-mono font-bold">{der.ac}</div>
                    </div>
                    <div className="text-center flex-1">
                      <div className="text-xs font-medium text-fg/70">PV</div>
                      <div className="font-mono font-bold">{der.hp}/{der.hpMax}</div>
                    </div>
                    <div className="text-center flex-1">
                      <div className="text-xs font-medium text-fg/70">Bônus</div>
                      <div className="font-mono font-bold">+{der.profBonus}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 gap-1 mb-3">
                    {ABILITY_ABVS.map((abv) => {
                      const total = totalScore(char, abv)
                      const mod = calcMod(total)
                      return (
                        <div key={abv} className="flex flex-col items-center gap-1">
                          <span className="text-[10px] uppercase font-semibold text-muted">{ABILITY_SHORT[abv as keyof typeof ABILITY_SHORT]}</span>
                          <span className="font-mono text-sm font-bold">{total}</span>
                          <span className={`text-[10px] ${mod >= 0 ? "text-success" : "text-danger"}`}>
                            {mod >= 0 ? "+" : ""}{mod}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); handleDelete(char.id || "", e) }}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
