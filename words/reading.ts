// Reads the last words out of a conversation's newest entries.

import { type EpochMs, epochOf } from "@earendil-works/pi-roam/v1";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/worker";
import type { Failure, Words } from "./own.ts";
import { INPUT_ENTRY, type InputData } from "./pi.worker.ts";
import { plainLine } from "./plain.ts";

type Entry = Pick<EntryRecord, "kind" | "data" | "model">;

/** Whether `entry` can change the last words: a step's results and Pi's own notes can't. */
export function counts({ model }: Entry): boolean {
	const role = model?.[0]?.role;
	return role === "user" || role === "assistant";
}

/** What was said last in `entries`, the newest first; `undefined` where nothing among them says anything. */
export function lastWords(entries: Iterable<Entry>): Words | undefined {
	let failure: Failure | undefined;
	let since = false;
	for (const entry of entries) {
		const message = entry.model?.[0];
		if (message?.role === "assistant") {
			if (message.stopReason === "error") {
				if (!since) failure ??= whyFailed(message.errorMessage);
				since = true;
				continue;
			}
			const calls = message.content.some(({ type }) => type === "toolCall");
			// Only an answer waits for the reader: words before a tool call are a step of the way.
			const line = plainLine(textOf(message.content), !calls && message.stopReason !== "aborted");
			if (line !== undefined)
				return {
					text: line.text,
					by: "agent",
					asks: line.asks && !since,
					...failed(failure),
					at: epochOf(message.timestamp),
				};
		} else if (message?.role === "user") {
			const said = saidBy(entry, message);
			if (said !== undefined) return { ...said, asks: false, ...failed(failure) };
			since = true;
		}
	}
	return undefined;
}

const failed = (failure: Failure | undefined) => (failure === undefined ? {} : { failure });

/** What someone sent; none for the session's own agents' reports and what Pi tells the agent. */
function saidBy(
	entry: Entry,
	message: { readonly content: string | readonly Part[]; readonly timestamp: number },
): (Pick<Words, "text" | "by" | "person" | "name"> & { readonly at: EpochMs }) | undefined {
	if (entry.kind !== INPUT_ENTRY || typeof message.content === "string") return undefined;
	const { author, mentions, chat } = entry.data as unknown as InputData;
	if (author.kind === "subagent" || author.kind === "conversation") return undefined;
	const blocks = (mentions ?? []).reduce((sum, each) => sum + each.blocks, 0);
	const text = textOf(message.content.slice(chat === undefined ? 1 : 2, message.content.length - blocks));
	const line = plainLine(text, false)?.text;
	if (line === undefined) return undefined;
	const name = author.name.slice(0, 200);
	const at = epochOf(message.timestamp);
	return author.kind === "person"
		? { text: line, by: "person", person: author.person, name, at }
		: { text: line, by: "other", name, at };
}

type Part = { readonly type: string; readonly text?: string };
const textOf = (parts: readonly Part[]) =>
	parts.flatMap(({ type, text }) => (type === "text" && text !== undefined ? [text] : [])).join("\n\n");

/** What providers' errors say, the surest signs first. */
const ERRORS = [
	["tooLong", /context.?(length|window)|too many tokens|prompt is too long|maximum context/i],
	["limit", /\b429\b|rate.?limit|usage limit|quota|insufficient.?(funds|credit)|billing/i],
	["signIn", /\b40[13]\b|unauthori[sz]ed|forbidden|invalid.{0,12}(api.?)?key|authenticat|sign.?in/i],
	["refused", /provider refused/i],
	["overloaded", /\b(503|529)\b|overloaded/i],
	["unreachable", /fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|network|socket|connection|timed? ?out/i],
] as const;

export const whyFailed = (error: string | undefined): Failure =>
	ERRORS.find(([, signs]) => error !== undefined && signs.test(error))?.[0] ?? "modelError";
