import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Modal, FIELD } from "../ui"
import { useSheet } from "../context"

type Note = { id: string; title: string; content: string }

const newNoteId = () => `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const noteList = (char: any): Note[] => (Array.isArray(char.notes) ? char.notes : typeof char.notes === "string" && char.notes ? [{ id: "n_antiga", title: "Anotações", content: char.notes }] : []).map((n: any) => ({
  id: n.id || newNoteId(),
  title: String(n.title || ""),
  content: String(n.content || ""),
}))

export function NotesTab() {
  const { char, update } = useSheet()
  const [open, setOpen] = useState<"add" | { id: string } | null>(null)
  const [draft, setDraft] = useState<Partial<Note>>({ title: "", content: "" })
  const [editingId, setEditingId] = useState<string | null>(null)

  const notes = noteList(char)
  const [viewId, setViewId] = useState<string | null>(null)
  const viewing = notes.find((n) => n.id === viewId)

  const startAdd = () => { setEditingId(null); setDraft({ title: "", content: "" }); setOpen("add") }
  const startEdit = (id: string) => {
    const n = notes.find((x) => x.id === id)
    if (n) { setDraft({ title: n.title, content: n.content }); setEditingId(id); setOpen({ id }) }
  }
  const remove = (id: string) => { update({ notes: notes.filter((x) => x.id !== id) }) }
  const saveNote = () => {
    const title = String(draft.title || "").trim()
    if (!title) return
    const next: Note[] = notes.map((n) => (n.id === editingId ? { ...n, title, content: draft.content || "" } : n))
    if (open === "add") next.push({ id: newNoteId(), title, content: draft.content || "" })
    update({ notes: next })
    setOpen(null)
    setEditingId(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-fg">Notas</h2>
        <Button size="sm" onClick={startAdd}>+ Nova nota</Button>
      </div>
      {notes.length === 0 && <p className="text-sm text-muted">Sem notas ainda.</p>}
      <div className="space-y-2">
        {notes.map((n) => (
          <button key={n.id} type="button" onClick={() => setViewId(n.id)} className="w-full break-words rounded-lg border border-white/10 bg-white/5 p-3 text-left font-semibold text-fg">{n.title || "(sem título)"}</button>
        ))}
      </div>

      {viewing && !open && (
        <Modal title={viewing.title || "(sem título)"} onClose={() => setViewId(null)} footer={<>
          <Button variant="outline" onClick={() => { remove(viewing.id); setViewId(null) }}>Excluir</Button>
          <Button variant="outline" onClick={() => setViewId(null)}>Fechar</Button>
          <Button onClick={() => startEdit(viewing.id)}>Editar</Button>
        </>}>
          <p className="whitespace-pre-wrap break-words text-sm text-fg">{viewing.content || "Sem descrição."}</p>
        </Modal>
      )}

      {open && (
        <Modal title={editingId ? "Editar nota" : "Nova nota"} onClose={() => setOpen(null)} footer={<>
          <Button variant="outline" onClick={() => setOpen(null)}>Cancelar</Button>
          <Button onClick={saveNote}>Salvar</Button>
        </>}>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs text-muted">Título</label>
              <input className={FIELD} value={draft.title || ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-muted">Descrição</label>
              <textarea className={FIELD} rows={4} value={draft.content || ""} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
