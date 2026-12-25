// The person's color theme: whose colors the page draws. Light or dark stays the page frame's own Theme preference.

import { oneOf } from "@earendil-works/pi-roam/v1";
import { tenpiPlugin } from "./plugin.ts";

/** The color themes: Pi's own (the default), Tenpi and Tenpi Soft. */
export type ColorThemeValue = "pi" | "tenpi" | "soft";

/** The person's color theme. */
export const ColorTheme = tenpiPlugin.preference<ColorThemeValue>("color-theme", {
	version: 1,
	schema: oneOf("pi", "tenpi", "soft"),
	default: "pi",
});
