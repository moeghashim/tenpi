// The page's side: the bar over the message box in place of Pi's, for as long as the plugin is on.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf } from "@earendil-works/pi-roam/v1/web";
import { AgentsBar } from "./bar.tsx";
import { messages } from "./messages.ts";
import { SubagentsBar } from "./pi.web.ts";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(SubagentsBar, AgentsBar, { replaces: true })]);
	self.contribute(Translations, messages.translations);
});
