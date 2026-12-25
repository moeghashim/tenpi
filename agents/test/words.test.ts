// The words a row says, and what is read out of a subagent's conversation.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EntryId, EntryRecord } from "@earendil-works/pi-roam/v1/worker";
import { answerOf, askOf, excerpt, firstAsk, lastTurn } from "../reading.ts";
import { doing, firstSentence, groupOf, whyFailed } from "../words.ts";

const SENTENCES: readonly (readonly [string, string | undefined])[] = [
	["All 214 tests pass. Nothing else changed.", "All 214 tests pass."],
	["## Summary\n\nThe **build** is [green](https://x.y) in `main`. More.", "The build is green in main."],
	["```ts\nconst a = 1;\n```\n\n- [x] Updated `theme.css` to 1.4. Then stopped.", "Updated theme.css to 1.4."],
	["| a | b |\n| - | - |\n\nTwo files differ", "Two files differ"],
	["Result\n======\n\n*Nothing* to do: snake_case_name stays!", "Nothing to do: snake_case_name stays!"],
	["# Only a heading", "Only a heading"],
	["هل انتهى العمل؟ نعم.", "هل انتهى العمل؟"],
	["```json\n{}\n```", undefined],
	["---\n\n***", undefined],
];

describe("a result's first sentence", () => {
	for (const [markdown, said] of SENTENCES)
		it(JSON.stringify(markdown), () => assert.equal(firstSentence(markdown), said));
});

describe("a state in words", () => {
	it("says what a tool does, never its name alone", () => {
		const using = (name: string) => doing({ kind: "tools", names: [name] });
		assert.equal(using("bash").key, "command");
		assert.equal(using("codemode").key, "script");
		assert.equal(using("pi__subagents__tools__send").key, "agents");
		assert.deepEqual(
			[using("mcp__github__list_issues")].map(({ key, params }) => [key, params]),
			[["using", ["list issues"]]],
		);
		assert.equal(using("constructor").key, "using");
		assert.equal(doing(undefined).key, "starting");
		assert.equal(doing({ kind: "thinking" }).key, "thinking");
	});
	it("says why a run failed, never by its code", () => {
		const why = (detail?: string) => whyFailed("model_error", detail).key;
		assert.equal(why("401 Invalid API key"), "signIn");
		assert.equal(why("429 Too Many Requests"), "limit");
		assert.equal(why("529 overloaded_error"), "overloaded");
		assert.equal(why("getaddrinfo ENOTFOUND api.x.y"), "unreachable");
		assert.equal(why("500 internal error"), "modelError");
		assert.equal(why(), "modelError");
		assert.equal(whyFailed("no_model", undefined).key, "noModel");
		assert.equal(whyFailed("something_new", undefined).key, "unanswered");
	});
	it("puts a stopped one with the done, one never heard of with the running", () => {
		assert.equal(groupOf({ run: { kind: "stopped" }, lastActivityAt: 5 as never }), "done");
		assert.equal(groupOf({ run: { kind: "idle" }, lastActivityAt: 0 as never }), "running");
	});
});

type Entry = Pick<EntryRecord, "id" | "kind" | "data" | "model">;
let last = 0;
const entry = (of: object): Entry => ({ id: ++last as EntryId, kind: "x", ...of }) as Entry;
const said = (author: object, text: string, data: object = {}, extra: readonly string[] = []) =>
	entry({
		kind: "pi.harness.input",
		data: { author, ...data },
		model: [
			{
				role: "user",
				content: ["<sender/>", ...("chat" in data ? ["<chat/>"] : []), text, ...extra].map((each) => ({
					type: "text",
					text: each,
				})),
			},
		],
	});
const MAIN = { kind: "conversation", conversation: "1", name: "main" };
const answer = (text: string, more: object = {}) =>
	entry({ model: [{ role: "assistant", stopReason: "stop", content: [{ type: "text", text }], ...more }] });
const call = (name: string, args: object = {}) =>
	entry({
		model: [
			{ role: "assistant", stopReason: "toolUse", content: [{ type: "toolCall", id: "c", name, arguments: args }] },
		],
	});

/** A conversation of `entries`, a page of two at a time. */
const talk = (...entries: Entry[]) => ({
	entries: async (query: { minEntryId?: number; order?: string }, _limit: number, cursor: unknown) => {
		const from = entries.filter(({ id }) => id >= (query.minEntryId ?? 0));
		if (query.order === "descending") from.reverse();
		const at = (cursor as number | undefined) ?? 0;
		return { items: from.slice(at, at + 2), next: at + 2 < from.length ? at + 2 : undefined };
	},
});
const turn = async (...entries: Entry[]) => {
	const conversation = talk(...entries) as never;
	const first = await firstAsk(conversation, undefined, {} as never);
	assert.ok(first !== undefined);
	return { task: first.ask.text, ...(await lastTurn(conversation, first.entry, {} as never)) };
};

describe("a subagent's conversation", () => {
	it("gives the words asked, without the sender, the chat and what mentions add", () => {
		assert.equal(askOf(said(MAIN, "Look", { mentions: [{ blocks: 1 }], chat: {} }, ["<file/>"]))?.text, "Look");
		assert.equal(askOf(said({ kind: "subagent", conversation: "4", name: "b" }, "Done")), undefined);
	});
	it("gives the answer, not a step on the way, a failed one or a stopped one", () => {
		assert.equal(answerOf(answer("Here."))?.text, "Here.");
		assert.equal(answerOf(call("read")), undefined);
		assert.equal(answerOf(answer("Half", { stopReason: "aborted" })), undefined);
		assert.match(answerOf(call("reply", { files: 3 }))?.text ?? "", /"files": 3/);
	});
	it("reads the task and its answer", async () => {
		assert.deepEqual(await turn(said(MAIN, "Do it"), call("read"), entry({}), answer("Did it")), {
			task: "Do it",
			message: null,
			result: { text: "Did it", cut: false },
		});
	});
	it("reads what was asked since, and no answer to it before there is one", async () => {
		const asked = [said(MAIN, "Do it"), answer("Did it"), said({ kind: "person", name: "Moe" }, "And that?")];
		assert.deepEqual(await turn(...asked), {
			task: "Do it",
			message: { text: "And that?", cut: false },
			result: null,
		});
		assert.equal((await turn(...asked, answer("That too"))).result?.text, "That too");
	});
	it("starts a fork at its own part", async () => {
		const [theirs, mine] = [said({ kind: "person", name: "Moe" }, "Hello"), said(MAIN, "Forked task")];
		assert.equal((await firstAsk(talk(theirs, mine) as never, mine.id, {} as never))?.ask.text, "Forked task");
	});
	it("cuts a long text at a word, never inside a character", () => {
		assert.deepEqual(excerpt("one two three four", 15), { text: "one two three", cut: true });
		assert.deepEqual(excerpt("😀😀", 3), { text: "😀", cut: true });
		assert.deepEqual(excerpt(" all ", 3), { text: "all", cut: false });
	});
});
