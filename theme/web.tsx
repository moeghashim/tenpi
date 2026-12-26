// The page's side: the color theme applied for the page's life, and its row under Appearance.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { messages } from "./messages.ts";
import { CodingScreenTitle, PreferenceViews } from "./pi.web.ts";
import { ColorTheme } from "./preferences.ts";
import { ColorThemeHold, ColorThemePicker } from "./theme.tsx";
import { ScreenTitle } from "./title.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, ColorThemeHold);
	self.contribute(Components, [componentOf(CodingScreenTitle, ScreenTitle, { replaces: true })]);
	self.contribute(PreferenceViews, [
		{
			preference: ColorTheme,
			title: messages.message("colorTheme"),
			group: messages.message("appearance"),
			component: ColorThemePicker,
		},
	]);
});
