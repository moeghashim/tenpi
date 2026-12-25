// The page's side: the app and its words.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { appView, InboxIcon } from "@earendil-works/pi-roam/v1/web";
import { PickUp } from "./app.tsx";
import { messages } from "./messages.ts";
import { PickUpApp } from "./plugin.ts";

export default defineFacet((_host, self) => {
	appView(self, { id: PickUpApp, title: messages.message("app"), icon: InboxIcon, component: PickUp });
	self.contribute(Translations, messages.translations);
});
