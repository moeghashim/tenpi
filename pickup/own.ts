// What the plugin keeps and lists: the person's mark on what they put away, and each part of the screen as a Selection of
// their sessions. A Selection's `where` is one level deep and a mark never set is "before" nothing, so what was never put
// away and what has news since are lists of their own. So is the first answer of a session whose maker left before it
// came: Pi marks a session read only as its answers show, and one never marked isn't unread to it.

import {
	allOf,
	attention,
	type EpochMs,
	int,
	marked,
	NO_TIME,
	type SelectionDefinition,
	touchedWithin,
	unread,
} from "@earendil-works/pi-roam/v1";
import { ReadAt, SessionSummary, SessionWorkspace } from "./pi.ts";
import { pickupPlugin } from "./plugin.ts";

/** When a session was last active as the person put it away: newer activity brings it back. */
export const PutAway = pickupPlugin.mark("put-away", int<EpochMs>({ min: 0 }), NO_TIME);

const SESSIONS = {
	kinds: [SessionWorkspace],
	depth: "below",
	sort: [{ by: "touchedAt", dir: "desc" }],
} as const satisfies SelectionDefinition;

const FAILED = attention("failed");
const AT_REST = attention("none", "needs-you");
const ANSWERED_AT = SessionSummary.field("answeredAt");
const UNREAD = unread(ReadAt, ANSWERED_AT);
const NEVER_READ = marked(ReadAt, NO_TIME);
/** A session never opened stops waiting after this: some are other people's or made by agents for agents. */
const LATELY = touchedWithin(7 * 24 * 60 * 60 * 1000, ANSWERED_AT);
const NEVER_PUT_AWAY = marked(PutAway, NO_TIME);
const NEWS_SINCE = unread(PutAway, "touchedAt");

export const FailedSessions = pickupPlugin.selection("failed", { ...SESSIONS, where: allOf(FAILED, NEVER_PUT_AWAY) });
export const FailedAgain = pickupPlugin.selection("failed-again", { ...SESSIONS, where: allOf(FAILED, NEWS_SINCE) });
export const AnsweredSessions = pickupPlugin.selection("answered", {
	...SESSIONS,
	where: allOf(AT_REST, UNREAD, NEVER_PUT_AWAY),
});
export const AnsweredAgain = pickupPlugin.selection("answered-again", {
	...SESSIONS,
	where: allOf(AT_REST, UNREAD, NEWS_SINCE),
});
export const FirstAnswers = pickupPlugin.selection("first-answers", {
	...SESSIONS,
	where: allOf(AT_REST, NEVER_READ, LATELY, NEVER_PUT_AWAY),
});
export const FirstAnswersAgain = pickupPlugin.selection("first-answers-again", {
	...SESSIONS,
	where: allOf(AT_REST, NEVER_READ, LATELY, NEWS_SINCE),
});
export const WorkingSessions = pickupPlugin.selection("working", { ...SESSIONS, where: attention("working") });
export const RestingSessions = pickupPlugin.selection("resting", {
	...SESSIONS,
	where: attention("none", "needs-you", "failed"),
});

export const SELECTIONS = [
	FailedSessions,
	FailedAgain,
	AnsweredSessions,
	AnsweredAgain,
	FirstAnswers,
	FirstAnswersAgain,
	WorkingSessions,
	RestingSessions,
] as const;
