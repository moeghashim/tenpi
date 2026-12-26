// What the plugin's facets share: a session's last words, the object its worker reports them to, and the one its readers
// get them from. After Mert Deveci's Beautiful Roam (MIT, see THIRD-PARTY-NOTICES.md).

import {
	bool,
	EpochMs,
	method,
	nul,
	obj,
	oneOf,
	opt,
	PersonId,
	Server,
	SessionId,
	type Static,
	str,
	union,
} from "@earendil-works/pi-roam/v1";
import { wordsPlugin } from "./plugin.ts";

/** The longest line kept. */
export const LINE_MAX = 200;

/** Why a model gave no answer, as far as its provider's error says. */
export const Failure = oneOf("signIn", "limit", "refused", "overloaded", "unreachable", "tooLong", "modelError");
export type Failure = Static<typeof Failure>;

/** What was said last in a session's main conversation, as one plain line. */
export const Words = obj({
	text: str({ max: LINE_MAX }),
	/** `other`: another session's agent, or a plugin's news. */
	by: oneOf("agent", "person", "other"),
	/** Who it was, unless the session's own agent. */
	person: opt(PersonId),
	name: opt(str({ max: 200 })),
	/** An answer that ends by asking something, with nothing said since. */
	asks: bool(),
	/** The answer after it failed, and why. */
	failure: opt(Failure),
	at: EpochMs,
});
export type Words = Static<typeof Words>;

/** Where a session's worker reports its last words: the session is the worker's own, never an argument. */
export const Reports = wordsPlugin.remote("reports", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({ session: SessionId }),
	state: {},
	methods: { report: method(Words) },
});

/** A session's last words, for people who may read its transcript; `null` before any were reported. */
export const LastWords = wordsPlugin.remote("last", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { words: union([Words, nul()]) },
});
