// Pi's worker parts, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1";
import type { ConversationKey, InputAuthor } from "@earendil-works/pi-roam/v1/harness";
import type { ConversationId } from "@earendil-works/pi-roam/v1/worker";
import type * as Harness from "@earendil-works/pi-roam/v1/worker/harness";

const harness = plugin("pi.harness");

/** Extensions of every conversation of the session. */
export const HarnessPlugins: typeof Harness.HarnessPlugins = harness.registry("plugins", { version: 1 });

/** The session's open harness. */
export const SessionHarness: typeof Harness.SessionHarness = harness.registry("session", { version: 1 });

/** What the session's people and agents chose: the subagents by name among it. */
export const SessionSettings: typeof Harness.SessionSettings = harness.registry("session-settings", { version: 1 });

/** The kind of a message to an agent, as Pi stores it, and what it keeps beside the words. */
export const INPUT_ENTRY = harness.id("input");
export type InputData = {
	readonly author: InputAuthor;
	/** Each mention's expansion: so many blocks at the message's end. */
	readonly mentions?: readonly { readonly blocks: number }[];
	/** What people said among themselves: one block after the sender's. */
	readonly chat?: object;
};

/** The one-shot subagents' own tool, whose arguments are their answer. */
export const REPLY_TOOL = "reply";

/** Two of the subagent tools: what starts one and what writes to one. */
export const SPAWN_TOOL = "pi__subagents__tools__spawn";
export const SEND_TOOL = "pi__subagents__tools__send";

/** A conversation's key and id: the same number, spelled outside and inside the harness. */
export const conversationKey = (id: ConversationId) => String(id) as ConversationKey;
export const conversationId = (key: ConversationKey) => Number(key) as ConversationId;
