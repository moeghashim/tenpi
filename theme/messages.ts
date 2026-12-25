// The plugin's texts people read.

import { tenpiPlugin } from "./plugin.ts";

export const messages = tenpiPlugin.messages({
	en: {
		colorTheme: "Color theme",
		appearance: "Appearance",
		pi: "Pi",
		tenpi: "Tenpi",
		soft: "Tenpi Soft",
		workspace: "Workspace",
		thingsNone: "Sessions only",
		thingsContent: "Things",
		thingsAll: "All things",
		notSaved: "Couldn't save your preference. Try again.",
	},
	de: {
		colorTheme: "Farbschema",
		appearance: "Darstellung",
		pi: "Pi",
		tenpi: "Tenpi",
		soft: "Tenpi Soft",
		workspace: "Arbeitsbereich",
		thingsNone: "Nur Sitzungen",
		thingsContent: "Dinge",
		thingsAll: "Alle Dinge",
		notSaved: "Deine Einstellung konnte nicht gespeichert werden. Versuch es noch einmal.",
	},
});
