// The page's parts of Pi this plugin uses, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1/web";
import type * as Coding from "@earendil-works/pi-roam/v1/web/coding";
import type * as WebPreferences from "@earendil-works/pi-roam/v1/web/preferences";

/** The rows of the person's Preferences. */
export const PreferenceViews: typeof WebPreferences.PreferenceViews = plugin("pi.preferences").registry("views", {
	version: 1,
});
export type PreferenceControlProps = WebPreferences.PreferenceControlProps;

/** The parts of the coding app's sidebar. */
export const CodingRailSections: typeof Coding.CodingRailSections = plugin("pi.coding").registry("rail-sections", {
	version: 1,
});
export type { CodingRailSection, RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";

/** A session's kind. */
export const SESSION = plugin("pi.sessions").id("session");

/** The mark on a session with the newest answer its reader saw. */
const READ_AT = plugin("pi.sessions").id("read-at");

export type Facts = Pick<
	Extract<Extract<Coding.RailRow, { kind: "workspace" }>["presence"], { kind: "present" }>,
	"attention" | "summary" | "marks"
>;

/** A session's state as every list of Pi's draws it, the first that holds. */
export function markOf(row: Facts): "failed" | "working" | "unread" | "idle" {
	if (row.attention === "failed" || row.attention === "working") return row.attention;
	const read = row.marks[READ_AT];
	const answered = row.summary?.answeredAt;
	return typeof read === "number" && typeof answered === "number" && read < answered ? "unread" : "idle";
}
