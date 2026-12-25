// The order of what waits, and where the person stays while it changes.

import assert from "node:assert/strict";
import { test } from "node:test";
import type { EpochMs, RequestId, SessionId } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { tightest, usedAt } from "../limits.ts";
import { type Ask, placeOf, queueOf, type SessionRow } from "../queue.ts";

const row = (name: string, touchedAt: number) => ({ row: ids.workspace(name), name, touchedAt }) as SessionRow;
const ask = (session: string, at: number): Ask => ({
	kind: "ask",
	key: `ask-${session}` as RequestId,
	text: "Which one?",
	why: "",
	from: ids.workspace(session) as unknown as SessionId,
	asker: "Pi",
	at: at as EpochMs,
});

test("puts questions first, then answers and failures by time", () => {
	const items = queueOf([ask("a", 1), ask("b", 2)], [row("c", 5), row("d", 9)], [row("e", 7)]);
	assert.deepEqual(
		items.map(({ kind, at }) => [kind, at]),
		[
			["ask", 2],
			["ask", 1],
			["answer", 9],
			["failed", 7],
			["answer", 5],
		],
	);
});

test("shows a session that asks once, and one in two lists once", () => {
	const items = queueOf([ask("a", 1)], [row("a", 5), row("b", 3), row("b", 3)], [row("a", 5)]);
	assert.deepEqual(
		items.map(({ kind }) => kind),
		["ask", "answer"],
	);
});

test("stays with its card, else at its place", () => {
	const items = queueOf([], [row("a", 3), row("b", 2), row("c", 1)], []);
	const key = (name: string) => ids.workspace(name) as string;
	assert.equal(placeOf(items, undefined), 0);
	assert.equal(placeOf(items, { key: key("c"), at: 0 }), 2);
	assert.equal(placeOf(items, { key: key("gone"), at: 1 }), 1);
	assert.equal(placeOf(items, { key: key("gone"), at: 3 }), 2);
	assert.equal(placeOf([], { key: key("gone"), at: 3 }), 0);
});

test("shows the limit closest to its end, one that started again as unused", () => {
	const session = { label: "Session (5h)", used: 90, resetsAt: 100 };
	const weekly = { label: "Weekly", used: 40, resetsAt: null };
	const opus = { label: "Weekly · Opus", used: 99, resetsAt: null };
	assert.equal(tightest([weekly, session, opus], 50), session);
	assert.equal(tightest([weekly, session, opus], 100), weekly);
	assert.equal(tightest([opus], 0), opus);
	assert.equal(tightest([], 0), undefined);
	assert.equal(usedAt(session, 100), 0);
});
