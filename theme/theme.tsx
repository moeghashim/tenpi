// The color theme on the page: what applies it, and its row in the person's settings.

import { invalid } from "@earendil-works/pi-roam/v1";
import { useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useState } from "react";
import { scrollPastActivity } from "./activity-scroll.ts";
import { shareWindowRow } from "./app-window.ts";
import { pressWritesInComposer } from "./composer-press.ts";
import { messages } from "./messages.ts";
import { MyPreferences, preferenceValue } from "./pi.ts";
import { PreferenceChoice, type PreferenceControlProps } from "./pi.web.ts";
import { ColorTheme, type ColorThemeValue } from "./preferences.ts";
import { redrawIcons } from "./redraw-icons.ts";
import { ATTRIBUTES, remember, remembered } from "./remembered.ts";
import { SentPictures } from "./sent-pictures.tsx";
import { wears } from "./theme-now.ts";
import { showThumbnails } from "./thumbnails.ts";
import "./activity.module.css";
import "./app-window.module.css";
import "./composer-press.module.css";
import "./design.module.css";
import "./details.module.css";
import "./fonts.module.css";
import "./menus.module.css";
import "./questions.module.css";
import "./sent-files.module.css";
import "./soft.module.css";
import "./soft-layout.module.css";
import "./subagents.module.css";
import "./theme.module.css";
import "./thumbnails.module.css";
import "./window.module.css";

const CURRENT = ["current"] as const;

/** Applies the person's color theme for the page's life; until it is known, the one this browser saw last. */
export function ColorThemeHold() {
	const hold = useHeld(MyPreferences, { key: ColorTheme.name }, CURRENT);
	const current = hold.kind === "ready" ? hold.held.data.current : undefined;
	const live = current === undefined ? undefined : preferenceValue(ColorTheme, current);
	const [known, setKnown] = useState<ColorThemeValue>(remembered);
	if (live !== undefined && live !== known) setKnown(live);
	const theme = live ?? known;
	useLayoutEffect(() => {
		if (live !== undefined) remember(live);
	}, [live]);
	useLayoutEffect(() => {
		if (theme === "pi") return;
		const root = document.documentElement;
		const attribute = ATTRIBUTES[theme];
		root.setAttribute(attribute, "");
		announce(root);
		return () => {
			root.removeAttribute(attribute);
			announce(root);
		};
	}, [theme]);
	useLayoutEffect(() => (theme === "pi" ? undefined : scrollPastActivity()), [theme]);
	useLayoutEffect(() => (theme === "pi" ? undefined : shareWindowRow()), [theme]);
	useLayoutEffect(() => (theme === "pi" ? undefined : pressWritesInComposer()), [theme]);
	useLayoutEffect(() => (theme === "pi" ? undefined : showThumbnails()), [theme]);
	useLayoutEffect(() => wears(theme), [theme]);
	const drawn = theme !== "pi";
	useLayoutEffect(() => (drawn ? redrawIcons() : undefined), [drawn]);
	const { t } = useMessages(messages);
	// The words Soft's stylesheet draws, in the person's language.
	useLayoutEffect(() => {
		if (theme !== "soft") return;
		const { style } = document.documentElement;
		const words = {
			"--soft-workspace": t("workspace"),
			"--soft-things-none": t("thingsNone"),
			"--soft-things-content": t("thingsContent"),
			"--soft-things-all": t("thingsAll"),
		};
		for (const [name, word] of Object.entries(words)) style.setProperty(name, JSON.stringify(word));
		return () => {
			for (const name of Object.keys(words)) style.removeProperty(name);
		};
	}, [theme, t]);
	return drawn ? <SentPictures /> : null;
}

/**
 * Tells what watches `data-color-scheme` (open terminals, which copy the page's colors) that the colors changed, by
 * writing that attribute again as it is.
 */
function announce(root: HTMLElement): void {
	const scheme = root.getAttribute("data-color-scheme");
	root.setAttribute("data-color-scheme", scheme ?? "light");
	if (scheme === null) root.removeAttribute("data-color-scheme");
}

/** The color theme's row: Pi, Tenpi or Tenpi Soft, saved at once. */
export function ColorThemePicker(named: PreferenceControlProps) {
	const hold = useHeld(MyPreferences, { key: ColorTheme.name }, CURRENT);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const theme = held === undefined ? remembered() : preferenceValue(ColorTheme, held.data.current);
	const { t } = useMessages(messages);
	return (
		<PreferenceChoice
			onPick={async (value, ctx) => {
				if (held === undefined)
					throw invalid("args", "tenpi: not connected", { message: messages.message("notSaved") });
				await held.plain.set({ version: ColorTheme.version, value }, ctx);
			}}
			options={[
				{ value: "pi", label: t("pi") },
				{ value: "tenpi", label: t("tenpi") },
				{ value: "soft", label: t("soft") },
			]}
			value={theme}
			{...named}
		/>
	);
}
