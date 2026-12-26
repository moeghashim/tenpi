// The page's parts of Pi's preferences, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1/web";
import type { TitleBarTitle as PiTitleBarTitle } from "@earendil-works/pi-roam/v1/web/chrome";
import type { CodingScreenTitleProps } from "@earendil-works/pi-roam/v1/web/coding";
import type * as WebPreferences from "@earendil-works/pi-roam/v1/web/preferences";

const preferences = plugin("pi.preferences");

/** The rows of the person's Preferences. */
export const PreferenceViews: typeof WebPreferences.PreferenceViews = preferences.registry("views", { version: 1 });

/** One such row: a choice among values. */
export const PreferenceChoice = preferences.component<WebPreferences.PreferenceChoiceProps<string>>("choice");

export type PreferenceControlProps = WebPreferences.PreferenceControlProps;

/** What the coding app names in the title bar while its sidebar is put away. */
export const CodingScreenTitle = plugin("pi.coding").component<CodingScreenTitleProps>("screen-title");

/** The page's title in the window's title bar. */
export const TitleBarTitle: typeof PiTitleBarTitle = plugin("pi.chrome").component("title-bar-title");
