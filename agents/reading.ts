// Reads a subagent's own conversation: what it was asked, and its answer to that.

import type { Context } from "@earendil-works/pi-roam/v1";
import type { Conversation, EntryId, EntryRecord } from "@earendil-works/pi-roam/v1/worker";
import { ASKED_MAX, type Detail, type Excerpt, RESULT_MAX } from "./own.ts";
import { INPUT_ENTRY, type InputData, REPLY_TOOL } from "./pi.worker.ts";

const PAGE = 50;

/** The first `max` characters of `text`, to a word's end where one is near. */
export function excerpt(text: string, max: number): Excerpt {
	const whole = text.trim();
	if (whole.length <= max) return { text: whole, cut: false };
	const start = whole.slice(0, max);
	const word = start.search(/\s\S*$/);
	// Never half of a character that takes two places.
	const cut = word > max * 0.8 ? start.slice(0, word) : start.replace(/[\uD800-\uDBFF]$/, "");
	return { text: cut.trimEnd(), cut: true };
}

/** What `entry` asked of the agent that got it; none for anything else, a subagent's report among it. */
export function askOf(entry: Pick<EntryRecord, "kind" | "data" | "model">): Excerpt | undefined {
	const message = entry.model?.[0];
	if (entry.kind !== INPUT_ENTRY || message?.role !== "user") return undefined;
	const { author, mentions, chat } = entry.data as unknown as InputData;
	if (author.kind === "subagent" || typeof message.content === "string") return undefined;
	const blocks = (mentions ?? []).reduce((sum, each) => sum + each.blocks, 0);
	const said = message.content.slice(chat === undefined ? 1 : 2, message.content.length - blocks);
	return excerpt(said.map((part) => (part.type === "text" ? part.text : "")).join("\n"), ASKED_MAX);
}

/** What `entry` answers for good: its words, or a one-shot's reply; none for a step on the way or a failed answer. */
export function answerOf(entry: Pick<EntryRecord, "model">): Excerpt | undefined {
	const message = entry.model?.[0];
	if (message?.role !== "assistant" || message.stopReason === "error" || message.stopReason === "aborted")
		return undefined;
	const calls = message.content.filter((part) => part.type === "toolCall");
	const reply = calls.find(({ name }) => name === REPLY_TOOL);
	if (reply !== undefined)
		return excerpt(`\`\`\`json\n${JSON.stringify(reply.arguments, null, 2)}\n\`\`\``, RESULT_MAX);
	const text = message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
	return calls.length > 0 || text.trim() === "" ? undefined : excerpt(text, RESULT_MAX);
}

/** The first thing `conversation` was asked, from entry `from` on (a fork's own part). */
export async function firstAsk(
	conversation: Pick<Conversation, "entries">,
	from: EntryId | undefined,
	context: Context,
): Promise<{ readonly entry: EntryId; readonly ask: Excerpt } | undefined> {
	const query = { order: "ascending", ...(from === undefined ? {} : { minEntryId: from }) } as const;
	for await (const entry of entriesOf(conversation, query, context)) {
		const ask = askOf(entry);
		if (ask !== undefined) return { entry: entry.id, ask };
	}
	return undefined;
}

/** The last thing `conversation` was asked since entry `first`, and the answer that stands: none once more came in. */
export async function lastTurn(
	conversation: Pick<Conversation, "entries">,
	first: EntryId,
	context: Context,
): Promise<Pick<Detail, "message" | "result">> {
	let result: Excerpt | null | undefined;
	for await (const entry of entriesOf(conversation, { order: "descending", minEntryId: first }, context)) {
		const role = entry.model?.[0]?.role;
		if (result === undefined && role !== undefined) result = answerOf(entry) ?? null;
		const message = entry.id === first ? undefined : askOf(entry);
		if (message !== undefined) return { message, result: result ?? null };
	}
	return { message: null, result: result ?? null };
}

async function* entriesOf(
	conversation: Pick<Conversation, "entries">,
	query: Parameters<Conversation["entries"]>[0],
	context: Context,
): AsyncGenerator<EntryRecord> {
	let cursor: Parameters<Conversation["entries"]>[2];
	do {
		const page = await conversation.entries(query, PAGE, cursor, context);
		yield* page.items;
		cursor = page.next;
	} while (cursor !== undefined);
}
