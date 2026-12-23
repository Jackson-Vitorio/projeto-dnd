import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Modal, FIELD } from "../ui"
import { useSheet } from "../context"

type Note = { id: string; title: string; content: string }

const newNoteId = () => `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const noteList = (char: any): Note[] => (Array.isArray(char.notes) ? char.notes : []).map((n: any) => ({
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

  const startAdd = () => { setDraft({ title: "", content: "" }); setOpen("add") }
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
          <div key={n.id} className="flex min-w-0 items-start justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="min-w-0 flex-1" onClick={() => startEdit(n.id)}>
              <p className="break-words font-semibold text-fg">{n.title || "(sem título)"}</p>
              {n.content && <p className="break-words text-xs text-muted line-clamp-2">{n.content}</p>}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <button type="button" className="text-xs text-accent underline" onClick={(e) => { e.stopPropagation(); startEdit(n.id) }}>Editar</button>
              <button type="button" className="text-xs text-danger underline" onClick={(e) => { e.stopPropagation(); remove(n.id) }}>Excluir</button>
            </div>
          </div>
        ))}
      </div>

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
              <label className="block text-xs text-muted">Conteúdo</label>
              <textarea className={FIELD} rows={4} value={draft.content || ""} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
