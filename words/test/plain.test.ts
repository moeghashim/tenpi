// A message as one plain line, and what is said last in a conversation.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/worker";
import { LINE_MAX } from "../own.ts";
import { plainLine } from "../plain.ts";
import { lastWords } from "../reading.ts";

const ANSWERS: readonly (readonly [answer: string, line: string | undefined, asks?: true])[] = [
	[
		"## Done\n\nThe **cart** asks `once` now, see [the diff](https://pi.dev).",
		"Done · The cart asks once now, see the diff.",
	],
	["It is in `oncall.md`. All pass. Shall I add the migration?", "Shall I add the migration?", true],
	["Fixed.\n\n**Shall I also round the tax?**", "Shall I also round the tax?", true],
	["Why was it slow? It read every product.", "Why was it slow? It read every product."],
	["Two ways:\n\n- Keep it\n- Drop it\n\nWhich one (say so)?", "Which one (say so)?", true],
	["هل أتابع؟", "هل أتابع؟", true],
	["Before:\n\n```js\nwhy();\n```\n\n| a | b |\n| - | - |\n\n---\n\n- First\n- [x] Second", "Before: First · Second"],
	["Over two\nlines, *all* one.", "Over two lines, all one."],
	["Set `MAX_CART_ITEMS` to 2 * 12, _not_ 24.", "Set MAX_CART_ITEMS to 2 * 12, not 24."],
	["```sh\nnpm test\n```", "npm test"],
	["---\n\n***", undefined],
	["", undefined],
];

describe("an answer's line", () => {
	for (const [answer, line, asks = false] of ANSWERS)
		it(JSON.stringify(answer), () =>
			assert.deepEqual(plainLine(answer, true), line === undefined ? undefined : { text: line, asks }),
		);
	it("starts at its beginning where it is no answer", () => {
		assert.deepEqual(plainLine("I look first. Is it there?", false), {
			text: "I look first. Is it there?",
			asks: false,
		});
	});
	it("is cut to its length, never inside a character", () => {
		const { text = "" } = plainLine("🙂".repeat(LINE_MAX), true) ?? {};
		assert.ok(text.length <= LINE_MAX && text.endsWith("🙂…"));
	});
});

type Entry = Pick<EntryRecord, "kind" | "data" | "model">;
const said = (author: object, text: string, data: object = {}, extra: readonly string[] = []) =>
	({
		kind: "pi.harness.input",
		data: { author, ...data },
		model: [
			{
				role: "user",
				timestamp: 5,
				content: ["<sender/>", ...("chat" in data ? ["<chat/>"] : []), text, ...extra].map((each) => ({
					type: "text",
					text: each,
				})),
			},
		],
	}) as unknown as Entry;
const answer = (text: string, more: object = {}, ...parts: object[]) =>
	({
		kind: "pi.assistant",
		model: [
			{ role: "assistant", timestamp: 7, stopReason: "stop", content: [{ type: "text", text }, ...parts], ...more },
		],
	}) as unknown as Entry;
const CALL = { type: "toolCall", id: "c", name: "bash", arguments: {} };
const RESULT = { kind: "pi.tool-result", model: [{ role: "toolResult", content: [] }] } as unknown as Entry;
const NOTE = {
	kind: "pi.things.reply",
	model: [{ role: "user", content: "Question status", timestamp: 1 }],
} as unknown as Entry;
const MOE = { kind: "person", person: "p1", name: "Moe" };
/** The last words of `entries`, the oldest first. */
const last = (...entries: Entry[]) => lastWords(entries.reverse());

describe("the last words", () => {
	it("are the newest message's, past the steps without words", () => {
		const step = answer("", { stopReason: "toolUse" }, CALL);
		assert.deepEqual(last(said(MOE, "Go"), answer("I look.", {}, CALL), RESULT, step, RESULT), {
			text: "I look.",
			by: "agent",
			asks: false,
			at: 7,
		});
	});
	it("ask only as an answer nobody answered yet", () => {
		assert.equal(last(answer("Shall I?"))?.asks, true);
		assert.equal(last(answer("Is it there?", {}, CALL))?.asks, false, "a step on the way");
		assert.equal(last(answer("Shall I?"), NOTE)?.asks, false, "something came since");
		assert.deepEqual(last(answer("Shall I?"), said(MOE, "Why?")), {
			text: "Why?",
			by: "person",
			person: "p1",
			name: "Moe",
			asks: false,
			at: 5,
		});
	});
	it("leave out the sender, the chat and what mentions add", () => {
		assert.equal(last(said(MOE, "Look", { mentions: [{ blocks: 1 }], chat: {} }, ["<file/>"]))?.text, "Look");
	});
	it("name another session's agent and a plugin, and pass over the session's own subagents", () => {
		assert.deepEqual(
			[last(said({ kind: "agent", session: "s", name: "Bo" }, "Hi"))].map((w) => [w?.by, w?.name]),
			[["other", "Bo"]],
		);
		assert.equal(last(answer("Mine."), said({ kind: "subagent", name: "a" }, "Report"))?.text, "Mine.");
	});
	it("say why the answer after them failed", () => {
		const failed = (errorMessage: string) => answer("", { stopReason: "error", errorMessage });
		assert.deepEqual(last(said(MOE, "Go"), failed("429 Too Many Requests"))?.failure, "limit");
		assert.deepEqual(last(said(MOE, "Go"), failed("500"))?.failure, "modelError");
		assert.equal(last(failed("429"), answer("Works again."))?.failure, undefined);
	});
	it("are none where nobody said anything", () => assert.equal(last(RESULT), undefined));
});
