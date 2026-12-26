// Pi's worker parts, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1";
import type { ConversationKey, InputAuthor } from "@earendil-works/pi-roam/v1/harness";
import type { ConversationId } from "@earendil-works/pi-roam/v1/worker";
import type * as Harness from "@earendil-works/pi-roam/v1/worker/harness";

const harness = plugin("pi.harness");

/** The session's open harness. */
export const SessionHarness: typeof Harness.SessionHarness = harness.registry("session", { version: 1 });

/** What the session's people and agents chose: its main conversation among it. */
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

/** A conversation's id: its key's number. */
export const conversationId = (key: ConversationKey) => Number(key) as ConversationId;
