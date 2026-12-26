// What a list says of a session under its name, wherever the session is listed.

import { type MessageData, sessionOf, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useHeld, useMe, useMessages, useMessageText } from "@earendil-works/pi-roam/v1/web";
import { useAsked } from "./asked.ts";
import { messages } from "./messages.ts";
import { LastWords, type Words } from "./own.ts";
import { type Facts, markOf } from "./pi.web.ts";

const WORDS = ["words"] as const;
const { message } = messages;

export type Line = {
	/** Empty for a session nothing is known of: its worker hasn't run since the plugin came. */
	readonly text: string;
	readonly tone: "quiet" | "asks" | "failed";
};

/** The line of `session`, listed with `facts`; `undefined` while it is on its way. */
export function useLine(session: WorkspaceId, facts: Facts): Line | undefined {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const me = useMe();
	const asked = useAsked(session);
	const hold = useHeld(LastWords, { session: sessionOf(session) }, WORDS);
	const words = hold.kind === "ready" ? hold.held.data.words : null;
	const mark = markOf(facts);
	if (asked !== undefined) return { text: asked, tone: "asks" };
	if (mark === "failed") return { text: text(whyFailed(facts.summary?.reason, words)), tone: "failed" };
	if (hold.kind === "loading") return undefined;
	if (words === null) return { text: "", tone: "quiet" };
	const mine = words.by === "person" && me?.kind === "person" && me.person === words.person;
	return {
		text: mine ? t("you", words.text) : words.name === undefined ? words.text : t("said", words.name, words.text),
		tone: words.asks && mark !== "working" ? "asks" : "quiet",
	};
}

const REASONS = {
	no_model: "noModel",
	reset: "reset",
	faulted: "faulted",
	orphaned: "orphaned",
	interrupted: "interrupted",
	restart_limit: "interrupted",
	nothing_to_answer: "nothing",
	turn_limit: "turns",
} as const;

/** Why a session failed in words, never by its code. */
export function whyFailed(reason: unknown, words: Pick<Words, "failure"> | null): MessageData {
	if (reason === "model_error") return message(words?.failure ?? "modelError");
	return message(
		typeof reason === "string" && Object.hasOwn(REASONS, reason)
			? REASONS[reason as keyof typeof REASONS]
			: ("unanswered" as const),
	);
}
