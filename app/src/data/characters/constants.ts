export const ABILITY_ABVS = ["str", "dex", "con", "int", "wis", "cha"];

export const ABILITY_NAMES = {
	str: "Força",
	dex: "Destreza",
	con: "Constituição",
	int: "Inteligência",
	wis: "Sabedoria",
	cha: "Carisma",
};

export const ABILITY_SHORT = {
	str: "FOR",
	dex: "DES",
	con: "CON",
	int: "INT",
	wis: "SAB",
	cha: "CAR",
};

export const CLASS_HIT_DICE = {
	Barbarian: 12,
	Fighter: 10,
	Paladin: 10,
	Ranger: 10,
	Artificer: 8,
	Bard: 8,
	Cleric: 8,
	Druid: 8,
	Monk: 8,
	Rogue: 8,
	Warlock: 8,
	Sorcerer: 6,
	Wizard: 6,
};

export const CLASS_SAVES = {
	Barbarian: ["str", "con"],
	Bard: ["dex", "cha"],
	Cleric: ["wis", "cha"],
	Druid: ["int", "wis"],
	Fighter: ["str", "con"],
	Monk: ["str", "dex"],
	Paladin: ["wis", "cha"],
	Ranger: ["str", "dex"],
	Rogue: ["dex", "int"],
	Sorcerer: ["con", "cha"],
	Warlock: ["wis", "cha"],
	Wizard: ["int", "wis"],
	Artificer: ["con", "int"],
};

export const CLASS_SPELLCAST = {
	Bard: "cha",
	Cleric: "wis",
	Druid: "wis",
	Paladin: "cha",
	Ranger: "wis",
	Sorcerer: "cha",
	Warlock: "cha",
	Wizard: "int",
	Artificer: "int",
};

export const SUBCLASS_LEVELS = {
	Artificer: 3,
	Barbarian: 3,
	Bard: 3,
	Cleric: 3,
	Druid: 3,
	Fighter: 3,
	Monk: 3,
	Paladin: 3,
	Ranger: 3,
	Rogue: 3,
	Sorcerer: 3,
	Warlock: 3,
	Wizard: 3,
};

export const CLASS_SKILLS: Record<string, { count: number; skills: string[] }> = {
	Barbarian: { count: 2, skills: ["Animal Handling", "Athletics", "Intimidation", "Nature", "Perception", "Survival"] },
	Bard: { count: 3, skills: ["Acrobatics", "Animal Handling", "Arcana", "Athletics", "Deception", "History", "Insight", "Intimidation", "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Religion", "Sleight of Hand", "Stealth", "Survival"] },
	Cleric: { count: 2, skills: ["History", "Insight", "Medicine", "Persuasion", "Religion"] },
	Druid: { count: 2, skills: ["Arcana", "Animal Handling", "Insight", "Medicine", "Nature", "Perception", "Religion", "Survival"] },
	Fighter: { count: 2, skills: ["Acrobatics", "Animal Handling", "Athletics", "History", "Insight", "Intimidation", "Perception", "Survival"] },
	Monk: { count: 2, skills: ["Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth"] },
	Paladin: { count: 2, skills: ["Athletics", "Insight", "Intimidation", "Medicine", "Persuasion", "Religion"] },
	Ranger: { count: 3, skills: ["Animal Handling", "Athletics", "Insight", "Investigation", "Nature", "Perception", "Religion", "Stealth", "Survival"] },
	Rogue: { count: 4, skills: ["Acrobatics", "Athletics", "Deception", "Insight", "Intimidation", "Investigation", "Perception", "Performance", "Persuasion", "Sleight of Hand", "Stealth", "Survival"] },
	Sorcerer: { count: 2, skills: ["Arcana", "Deception", "Insight", "Intimidation", "Persuasion", "Religion"] },
	Warlock: { count: 2, skills: ["Arcana", "Deception", "History", "Intimidation", "Investigation", "Nature", "Religion"] },
	Wizard: { count: 2, skills: ["Arcana", "History", "Insight", "Investigation", "Medicine", "Religion"] },
	Artificer: { count: 2, skills: ["Arcana", "History", "Investigation", "Nature", "Perception", "Sleight of Hand"] },
};

export const SKILLS = [
	{ name: "Acrobacia", abil: "dex" },
	{ name: "Adestrar Animais", abil: "wis" },
	{ name: "Arcanismo", abil: "int" },
	{ name: "Atletismo", abil: "str" },
	{ name: "Atuação", abil: "cha" },
	{ name: "Enganação", abil: "cha" },
	{ name: "Furtividade", abil: "dex" },
	{ name: "História", abil: "int" },
	{ name: "Intimidação", abil: "cha" },
	{ name: "Intuição", abil: "wis" },
	{ name: "Investigação", abil: "int" },
	{ name: "Medicina", abil: "wis" },
	{ name: "Natureza", abil: "int" },
	{ name: "Percepção", abil: "wis" },
	{ name: "Persuasão", abil: "cha" },
	{ name: "Prestidigitação", abil: "dex" },
	{ name: "Religião", abil: "int" },
	{ name: "Sobrevivência", abil: "wis" },
];

export const SKILL_KEY_TO_PT: Record<string, string> = {
	"Acrobatics": "Acrobacia",
	"Animal Handling": "Adestrar Animais",
	"Arcana": "Arcanismo",
	"Athletics": "Atletismo",
	"Deception": "Enganação",
	"History": "História",
	"Insight": "Intuição",
	"Intimidation": "Intimidação",
	"Investigation": "Investigação",
	"Medicine": "Medicina",
	"Nature": "Natureza",
	"Perception": "Percepção",
	"Performance": "Atuação",
	"Persuasion": "Persuasão",
	"Religion": "Religião",
	"Sleight of Hand": "Prestidigitação",
	"Stealth": "Furtividade",
	"Survival": "Sobrevivência",
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const POINT_BUY_COSTS: Record<number, number> = {
	8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9,
};

export const POINT_BUY_BUDGET = 27;

export function calcMod(score: number): number {
	return Math.floor((score - 10) / 2);
}

export function calcProfBonus(level: number): number {
	return Math.ceil(level / 4) + 1;
}

export function rollAbilityScore(): number {
	return Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1;
}

export function rollAbilityScoreDropLowest(): number {
	const rolls = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
	rolls.sort((a, b) => a - b);
	return rolls[1] + rolls[2] + rolls[3];
}

export function getRaceAbilities(race: Record<string, any>): Record<string, number> {
	const abils: Record<string, number> = {};
	const score = race.score || {};
	ABILITY_ABVS.forEach((a: string) => {
		if (score[a]) abils[a] = score[a];
	});
	if (race.ability?.choose) {
		const chosen = race.ability.chosen || {};
		Object.entries(chosen).forEach(([a, v]: [string, any]) => {
			abils[a] = (abils[a] || 0) + Number(v);
		});
	}
	return abils;
}

export function createDefaultCharacter() {
	return {
		id: `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
		name: "",
		playerName: "",
		race: null,
		background: null,
		className: "",
		subclass: null,
		level: 1,
		alignment: "Neutro",
		scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
		rawScores: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
		hp: { max: 10, current: 10, temp: 0 },
		ac: 10,
		initiative: 0,
		speed: 30,
		languages: [],
		proficiencies: [],
		weapons: [],
		armors: [],
		shields: [],
		armor: null,
		items: [],
		spells: [],
		features: [],
		uses: {},
		currency: { pp: 0, gp: 0, sp: 0, cp: 0 },
		sheetOrder: [],
		created: Date.now(),
		updated: Date.now(),
	};
}

export function isAnyCaster(char: Record<string, any>): boolean {
	if (!char.className) return false;
	return !!CLASS_SPELLCAST[char.className as keyof typeof CLASS_SPELLCAST];
}

export function hasUsesModuleContent(char: Record<string, any>): boolean {
	return (char.features && char.features.length > 0) || (char.uses && Object.keys(char.uses).length > 0);
}

export function getSheetOrder(char: Record<string, any>): string[] {
	const SHEET_MODULE_DEFAULT_ORDER = ["stats", "combat", "resources", "spells", "features", "equipment", "notes"];
	const SHEET_MODULE_DEFS: Record<string, boolean> = {
		stats: true,
		combat: true,
		resources: true,
		spells: true,
		features: true,
		equipment: true,
		notes: true,
	};
	let ids = (char && Array.isArray(char.sheetOrder)) ? char.sheetOrder.slice() : [];
	ids = ids.filter((id) => id && SHEET_MODULE_DEFS[id]);
	if (!ids.length) ids = SHEET_MODULE_DEFAULT_ORDER.slice();
	else SHEET_MODULE_DEFAULT_ORDER.forEach((id) => { if (ids.indexOf(id) === -1) ids.push(id); });
	if (!isAnyCaster(char)) ids = ids.filter((id) => id !== "spells");
	if (!hasUsesModuleContent(char)) ids = ids.filter((id) => id !== "uses");
	return ids;
}

export function ensureDefaultUnarmed(char: Record<string, any>): void {
	if (!char || !Array.isArray(char.weapons)) return;
	const has = char.weapons.some((w) => w && (w.isDefault || /desarmado/i.test(w.name || "")));
	if (!has) {
		char.weapons.unshift({
			name: "Ataque Desarmado",
			dmg1: "1",
			dmgType: "Contundente",
			modifier: "str",
			equipped: true,
			isDefault: true,
		});
	}
}
