const STORAGE_KEY = "5etools_characters";

export const CharactersStore = {
	getAll(): Record<string, any>[] {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			return raw ? JSON.parse(raw) : [];
		} catch (e) {
			console.error("Erro ao ler fichas:", e);
			return [];
		}
	},

	getById(id: string): Record<string, any> | null {
		return this.getAll().find((c: Record<string, any>) => c.id === id) || null;
	},

	save(character: Record<string, any>): Record<string, any> {
		const all = this.getAll();
		if (character.id != null) {
			const clean = String(character.id).replace(/[^a-zA-Z0-9_-]/g, "");
			if (clean !== String(character.id)) {
				character.id = this._genId();
			}
		}
		if (character.id) {
			const ix = all.findIndex((c: Record<string, any>) => c.id === character.id);
			if (ix >= 0) {
				character.updated = Date.now();
				all[ix] = character;
			} else {
				character.id = this._genId();
				character.updated = Date.now();
				all.push(character);
			}
		} else {
			character.id = this._genId();
			character.updated = Date.now();
			all.push(character);
		}
		this._write(all);
		return character;
	},

	remove(id: string) {
		const all = this.getAll().filter((c: Record<string, any>) => c.id !== id);
		this._write(all);
	},

	_genId(): string {
		return `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
	},

	_write(all: Record<string, any>[]) {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
		} catch (e) {
			console.error("Erro ao salvar fichas:", e);
		}
	},
};
