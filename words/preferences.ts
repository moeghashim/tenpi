// Whether the person sees a tile before each session.

import { bool } from "@earendil-works/pi-roam/v1";
import { wordsPlugin } from "./plugin.ts";

export const SessionTiles = wordsPlugin.preference<boolean>("session-tiles", {
	version: 1,
	schema: bool(),
	default: true,
});
