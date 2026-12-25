// What the plugin's facets share: what is kept of a subagent, the object a session's worker reports it to, and the one
// the session's readers get it from.

import {
	arr,
	bool,
	int,
	method,
	nul,
	obj,
	opt,
	Server,
	SessionId,
	type Static,
	str,
	union,
} from "@earendil-works/pi-roam/v1";
import { Key } from "./pi.ts";
import { agentsPlugin } from "./plugin.ts";

/** How much is kept: of what was asked, and of what came of it. */
export const ASKED_MAX = 600;
export const RESULT_MAX = 1500;

/** The start of a text, and whether there is more of it. */
export const Excerpt = obj({ text: str({ max: RESULT_MAX }), cut: bool() });
export type Excerpt = Static<typeof Excerpt>;

const ExcerptOrNull = union([Excerpt, nul()]);

const DETAIL = {
	/** Its first message. */
	task: ExcerptOrNull,
	/** The last one since, if any. */
	message: ExcerptOrNull,
	/** The answer to it; none while it works, or when it ended without one. */
	result: ExcerptOrNull,
	/** How long its last run took, in milliseconds. */
	took: union([int({ min: 0 }), nul()]),
};

/** What is known of a subagent, by its conversation. */
export const Detail = obj({ conversation: Key, ...DETAIL });
export type Detail = Static<typeof Detail>;

/** What changed of it. */
export const Change = obj({
	conversation: Key,
	task: opt(DETAIL.task),
	message: opt(DETAIL.message),
	result: opt(DETAIL.result),
	took: opt(DETAIL.took),
});
export type Change = Static<typeof Change>;

/** Where a session's worker reports its subagents: the session is the worker's own, never an argument. */
export const Reports = agentsPlugin.remote("reports", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({ session: SessionId }),
	state: {},
	methods: { report: method(Change) },
});

/** A session's subagents, for people who may read its transcript. */
export const Details = agentsPlugin.remote("details", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { details: arr(Detail) },
});
