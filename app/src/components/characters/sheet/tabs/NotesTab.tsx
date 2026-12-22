import { FIELD } from "../ui"
import { useSheet } from "../context"

const NOTE_FIELDS: [string, string][] = [["personality", "Personalidade"], ["ideals", "Ideais"], ["bonds", "Vínculos"], ["flaws", "Defeitos"], ["notes", "Notas"]]

export function NotesTab() {
  const { char, update } = useSheet()
  return (
    <div className="space-y-3">
      {NOTE_FIELDS.map(([key, label]) => (
        <label key={key} className="block text-sm text-fg">{label}
          <textarea className={FIELD} rows={3} value={char[key] || ""} onChange={(e) => update({ [key]: e.target.value })} />
        </label>
      ))}
    </div>
  )
}
