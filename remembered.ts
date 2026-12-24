// The color theme this browser saw last, kept in `localStorage` so a page starts in it before its connection answers.
// Only a hint: the person's preference replaces it once known.

import { tenpiPlugin } from "./plugin.ts";
import { ColorTheme, type ColorThemeValue } from "./preferences.ts";

/** Where the color theme is kept. */
export const REMEMBERED = tenpiPlugin.id("remembered");

/** The attribute on `<html>` that each theme's stylesheets follow; Pi's own has none. */
export const ATTRIBUTES = { tenpi: "data-tenpi-theme", soft: "data-soft-theme" } as const;

/** The head script: puts a remembered theme's attribute onto `<html>` before the first paint. */
export const HEAD_SCRIPT = `(() => {
	try {
		const attributes = ${JSON.stringify(ATTRIBUTES)};
		const theme = localStorage.getItem(${JSON.stringify(REMEMBERED)});
		if (theme !== null && Object.hasOwn(attributes, theme)) document.documentElement.setAttribute(attributes[theme], "");
	} catch {}
})();`;

/** The color theme this browser saw last, else the default. */
export function remembered(): ColorThemeValue {
	try {
		const kept = localStorage.getItem(REMEMBERED);
		return kept === "tenpi" || kept === "soft" ? kept : ColorTheme.default;
	} catch {
		return ColorTheme.default;
	}
}

/** Keeps `theme` for the next page's start. */
export function remember(theme: ColorThemeValue): void {
	try {
		localStorage.setItem(REMEMBERED, theme);
	} catch {
		// Storage refused: the next page starts in Pi's colors until the preference answers.
	}
}
