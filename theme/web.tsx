// The page's side: the color theme applied for the page's life, and its row under Appearance.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { pageHold } from "@earendil-works/pi-roam/v1/web";
import { messages } from "./messages.ts";
import { PreferenceViews } from "./pi.web.ts";
import { ColorTheme } from "./preferences.ts";
import { ColorThemeHold, ColorThemePicker } from "./theme.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, ColorThemeHold);
	self.contribute(PreferenceViews, [
		{
			preference: ColorTheme,
			title: messages.message("colorTheme"),
			group: messages.message("appearance"),
			component: ColorThemePicker,
		},
	]);
});
