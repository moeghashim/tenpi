// The server's side: the preference, and the head script that starts a page in the remembered color theme.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "./pi-preferences/contract.server.ts";
import { ColorTheme } from "./preferences.ts";
import { HEAD_SCRIPT } from "./remembered.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [ColorTheme]);
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
});
