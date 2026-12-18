import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"

type Any = Record<string, any>

export interface EquipmentItem {
  name: string
  [key: string]: any
}

interface EquipmentPopupProps {
  open: { index: number; item: EquipmentItem } | null
  onClose: () => void
  onSave: (patch: Any) => void
  onDelete: () => void
  itemType: 'weapon' | 'armor' | 'shield' | 'item'
  itemsData: EquipmentItem[]
  working: EquipmentItem
  equipped: boolean
  setWorking: (v: any) => void
  setEquipped: (v: boolean) => void
}

const FIELD = "w-full border border-white/10 rounded px-2 py-2 bg-card text-fg"

export function EquipmentPopup({
  open, onClose, onSave, onDelete, itemType, itemsData: _itemsData, working, equipped, setWorking, setEquipped
}: EquipmentPopupProps) {
  if (!open) return null

  const typeLabels: Record<string, string> = { weapon: 'Arma', armor: 'Armadura', shield: 'Escudo', item: 'Item' }
  const typeIcon: Record<string, ReactNode> = {
    weapon: <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
    armor: <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
    shield: <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    item: <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
  }

  const isNew = open.index === -1
  const title = isNew ? `Adicionar ${typeLabels[itemType]}` : `Editar ${typeLabels[itemType]}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-4">
          <span className="w-8 h-8 rounded bg-white/5 flex items-center justify-center">{typeIcon[itemType]}</span>
          <h2 className="text-lg font-bold text-fg">{title}</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-muted mb-1">Nome</label>
            <input className={FIELD} defaultValue={working.name} autoFocus onChange={(e) => setWorking({ ...working, name: e.target.value })} />
          </div>

          {itemType === 'weapon' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">Dano</label>
                <input className={FIELD} defaultValue={working.dmg1 || ''} placeholder="ex: 1d8" onChange={(e) => setWorking({ ...working, dmg1: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Tipo de Dano</label>
                <input className={FIELD} defaultValue={working.dmgType || ''} placeholder="ex: Cortante" onChange={(e) => setWorking({ ...working, dmgType: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Modificador</label>
                <select className={FIELD} defaultValue={working.modifier || 'str'} onChange={(e) => setWorking({ ...working, modifier: e.target.value })}>
                  <option value="str">Força</option>
                  <option value="dex">Destreza</option>
                  <option value="">Nenhum</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Propriedades</label>
                <input className={FIELD} defaultValue={working.properties || ''} placeholder="ex: Leve, Arremesso (20/60)" onChange={(e) => setWorking({ ...working, properties: e.target.value })} />
              </div>
            </div>
          )}

          {itemType === 'armor' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">CA Base</label>
                <input type="number" className={FIELD} defaultValue={working.ac || 10} onChange={(e) => setWorking({ ...working, ac: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Tipo</label>
                <input className={FIELD} defaultValue={working.type || ''} placeholder="ex: Leve, Média, Pesada" onChange={(e) => setWorking({ ...working, type: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Furtividade</label>
                <select className={FIELD} defaultValue={working.stealth ? 'true' : 'false'} onChange={(e) => setWorking({ ...working, stealth: e.target.value === 'true' })}>
                  <option value="false">Não</option>
                  <option value="true">Sim (Desvantagem)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Força Mínima</label>
                <input type="number" className={FIELD} defaultValue={working.str || 0} min={0} onChange={(e) => setWorking({ ...working, str: Number(e.target.value) })} />
              </div>
            </div>
          )}

          {itemType === 'shield' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">Bônus CA</label>
                <input type="number" className={FIELD} defaultValue={working.ac || 2} onChange={(e) => setWorking({ ...working, ac: Number(e.target.value) })} />
              </div>
            </div>
          )}

          {(itemType === 'weapon' || itemType === 'armor' || itemType === 'shield') && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs text-muted mb-1">Peso (lb)</label>
                <input type="number" className={FIELD} defaultValue={working.weight || 0} step={0.1} min={0} onChange={(e) => setWorking({ ...working, weight: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Custo</label>
                <input className={FIELD} defaultValue={working.cost || ''} placeholder="ex: 10 PO" onChange={(e) => setWorking({ ...working, cost: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Fonte</label>
                <input className={FIELD} defaultValue={working.source || ''} placeholder="ex: PHB" onChange={(e) => setWorking({ ...working, source: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Página</label>
                <input type="number" className={FIELD} defaultValue={working.page || 0} min={0} onChange={(e) => setWorking({ ...working, page: Number(e.target.value) })} />
              </div>
            </div>
          )}

          {itemType === 'item' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted mb-1">Quantidade</label>
                <input type="number" className={FIELD} defaultValue={working.quantity || 1} min={1} onChange={(e) => setWorking({ ...working, quantity: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Peso (lb)</label>
                <input type="number" className={FIELD} defaultValue={working.weight || 0} step={0.1} min={0} onChange={(e) => setWorking({ ...working, weight: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Custo</label>
                <input className={FIELD} defaultValue={working.cost || ''} placeholder="ex: 5 PO" onChange={(e) => setWorking({ ...working, cost: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Fonte</label>
                <input className={FIELD} defaultValue={working.source || ''} placeholder="ex: PHB" onChange={(e) => setWorking({ ...working, source: e.target.value })} />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <input type="checkbox" id="equip-check" className="rounded border-white/10 bg-card text-accent focus:ring-accent"
              defaultChecked={equipped} onChange={(e) => setEquipped(e.target.checked)} />
            <label htmlFor="equip-check" className="text-sm text-fg cursor-pointer">Equipado</label>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          {!isNew && <Button variant="outline" onClick={onDelete} className="text-danger border-danger hover:bg-danger/10">Excluir</Button>}
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave({ index: open.index, item: { ...working, equipped }, itemType })}>
            {isNew ? 'Adicionar' : 'Salvar'}
          </Button>
        </div>
      </div>
    </div>
  )
}