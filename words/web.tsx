// The page's side: the sidebar's sessions, the parts Pick Up places, and the row under Appearance.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { AskedHold } from "./asked.ts";
import { Line } from "./line.tsx";
import { messages } from "./messages.ts";
import { SessionLine, SessionTile } from "./parts.ts";
import { CodingRailSections, PreferenceViews } from "./pi.web.ts";
import { SessionTiles } from "./preferences.ts";
import { RAIL_PART } from "./rail.ts";
import { Tile } from "./tile.tsx";
import { TilesHold, TilesSwitch } from "./tiles.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, AskedHold);
	pageHold(self, TilesHold);
	self.contribute(CodingRailSections, [RAIL_PART]);
	self.contribute(Components, [componentOf(SessionTile, Tile), componentOf(SessionLine, Line)]);
	self.contribute(PreferenceViews, [
		{
			preference: SessionTiles,
			title: messages.message("tiles"),
			description: messages.message("tilesHint"),
			group: messages.message("appearance"),
			component: TilesSwitch,
		},
	]);
});
