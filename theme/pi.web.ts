// The page's parts of Pi's preferences, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1/web";
import type * as WebPreferences from "@earendil-works/pi-roam/v1/web/preferences";

const preferences = plugin("pi.preferences");

/** The rows of the person's Preferences. */
export const PreferenceViews: typeof WebPreferences.PreferenceViews = preferences.registry("views", { version: 1 });

/** One such row: a choice among values. */
export const PreferenceChoice = preferences.component<WebPreferences.PreferenceChoiceProps<string>>("choice");

export type PreferenceControlProps = WebPreferences.PreferenceControlProps;
