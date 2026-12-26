// The person's Session tiles preference on the page: followed once, read by every tile, and its row in their settings.

import { invalid } from "@earendil-works/pi-roam/v1";
import { ErrorLine, SwitchRow, useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect } from "react";
import { kept } from "./kept.ts";
import { messages } from "./messages.ts";
import { MyPreferences, preferenceValue } from "./pi.ts";
import type { PreferenceControlProps } from "./pi.web.ts";
import { wordsPlugin } from "./plugin.ts";
import { SessionTiles } from "./preferences.ts";

const CURRENT = ["current"] as const;
/** What this browser saw last, so a page starts with its names where they stay. */
const REMEMBERED = wordsPlugin.id("tiles");

const Tiles = kept(remembered());
export const useTiles = () => Tiles.use((on) => on);

function remembered(): boolean {
	try {
		return localStorage.getItem(REMEMBERED) !== "off";
	} catch {
		return SessionTiles.default;
	}
}

function useTilesPreference() {
	const hold = useHeld(MyPreferences, { key: SessionTiles.name }, CURRENT);
	const held = hold.kind === "ready" ? hold.held : undefined;
	return { held, on: held === undefined ? undefined : preferenceValue(SessionTiles, held.data.current) };
}

/** Follows the preference for the page's life. */
export function TilesHold() {
	const { on } = useTilesPreference();
	useLayoutEffect(() => {
		if (on === undefined) return;
		Tiles.set(on);
		try {
			localStorage.setItem(REMEMBERED, on ? "on" : "off");
		} catch {
			// Storage refused: the next page starts with tiles until the preference answers.
		}
	}, [on]);
	return null;
}

/** Its row under Appearance. */
export function TilesSwitch({ label, description }: PreferenceControlProps) {
	const { held, on } = useTilesPreference();
	const shown = useTiles();
	const action = useAction(held);
	return (
		<>
			<SwitchRow
				checked={on ?? shown}
				data={{ "data-tenpi-tiles": "" }}
				description={description}
				disabled={action.pending}
				label={label}
				onChange={(value) =>
					action.run(async (ctx) => {
						if (held === undefined)
							throw invalid("args", "words: not connected", { message: messages.message("notSaved") });
						await held.plain.set({ version: SessionTiles.version, value }, ctx);
					})
				}
			/>
			<ErrorLine text={action.error} />
		</>
	);
}
