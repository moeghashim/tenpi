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
		rename: "Rename",
		renameThis: (name: string) => `${name}, rename`,
		openPicture: (name: string) => `Open ${name}`,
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
		rename: "Umbenennen",
		renameThis: (name: string) => `${name}, umbenennen`,
		openPicture: (name: string) => `${name} öffnen`,
		notSaved: "Deine Einstellung konnte nicht gespeichert werden. Versuch es noch einmal.",
	},
});
