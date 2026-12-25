// The screen on page stand-ins: what waits, what works and what rests each in its part, the keys, and what a press does.

import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	allow,
	constant,
	BACKGROUND_CONTEXT as context,
	type EpochMs,
	PluginInfo,
	RequestInbox,
	type RequestInboxPage,
	type SessionId,
	type Static,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns, type StandIn } from "@earendil-works/pi-roam/v1/testing/page";
import { type Target, ViewHostProvider } from "@earendil-works/pi-roam/v1/web";
import { waitFor } from "@testing-library/dom";
import { PickUp } from "../app.tsx";
import {
	AnsweredSessions,
	FailedSessions,
	FirstAnswers,
	PutAway,
	RestingSessions,
	SELECTIONS,
	WorkingSessions,
} from "../own.ts";
import { SessionModels, SessionWorkspace } from "../pi.ts";

const pi = ids.workspace("pi");
const [asking, answered, first, failed, busy, idle] = [
	ids.workspace("asking"),
	ids.workspace("answered"),
	ids.workspace("first"),
	ids.workspace("failed"),
	ids.workspace("busy"),
	ids.workspace("idle"),
];

const asks = (session?: WorkspaceId): StandIn => {
	const row = {
		request: "r1",
		type: "pi.things.question",
		workspace: session,
		place: "Root",
		asker: "Pi",
		why: "It decides the rest.",
		input: null,
		description: "Which one?",
		rule: { kind: "first" },
		atLeast: "participant",
		raisedAt: 10 as EpochMs,
		expiresAt: 1e15 as EpochMs,
		eligible: 1,
		answered: 0,
		canAnswer: true,
		canWithdraw: false,
		outcome: null,
		available: true,
		youAnswered: false,
		conversation: { session: session as unknown as SessionId, key: "1" },
	} as unknown as Static<typeof RequestInboxPage>["rows"][number];
	const page = async () => ({ rows: session === undefined ? [] : [row] });
	return {
		serve: (host) =>
			host.serve(
				RequestInbox,
				() => ({ revision: constant("1"), count: async () => 1, page, actionablePage: page }),
				{ admit: () => constant(allow({})) },
			),
	};
};

/** No Tenpi Limits here. */
const noLimits: StandIn = {
	serve: (host) => host.serve(PluginInfo, () => ({ info: constant(null) }), { admit: () => constant(allow({})) }),
};

const models = (count: number): StandIn => ({
	serve: (host) =>
		host.serve(
			SessionModels,
			() => {
				const rows = Array.from({ length: count }, (_, at) => ({ provider: `p${at}` as never, name: "P", at }));
				const refuse = async () => {
					throw new Error("not asked here");
				};
				return {
					complete: constant(true),
					providers: constant(rows.map(({ provider }) => provider)),
					listed: constant({ rows, moreAfter: false }),
					definition: refuse,
					list: refuse,
					typed: refuse,
				};
			},
			{ admit: () => constant(allow({})) },
		),
});

let page: PageStandIns;
const opened: unknown[] = [];
afterEach(() => {
	opened.length = 0;
	return page.close(context);
});

type Lists = Partial<Record<"answered" | "first" | "failed" | "working" | "resting", readonly WorkspaceId[]>>;

async function screen(
	lists: Lists,
	{
		ask,
		providers = 1,
		extra = [],
		guest = false,
	}: { ask?: WorkspaceId; providers?: number; guest?: boolean; extra?: readonly WorkspaceId[] } = {},
) {
	const rows = new Map<unknown, readonly WorkspaceId[] | undefined>([
		[AnsweredSessions, lists.answered],
		[FirstAnswers, lists.first],
		[FailedSessions, lists.failed],
		[WorkingSessions, lists.working],
		[RestingSessions, lists.resting],
	]);
	const session = (workspace: WorkspaceId, name: string, touchedAt: number, attention = "none") => ({
		workspace,
		kind: SessionWorkspace.name,
		name,
		facts: { touchedAt: touchedAt as EpochMs, attention: attention as "none" },
	});
	page = await pageStandIns(
		{
			as: { person: ids.person("anna"), name: "Anna", owner: true },
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				...(guest ? { ticks: "inert" as const } : {}),
				children: [
					session(asking, "Asking", 900, "working"),
					session(answered, "Answered", 800),
					session(first, "First", 700),
					session(failed, "Broken", 600, "failed"),
					session(busy, "Busy", 500, "working"),
					session(idle, "Idle", 400),
					...extra.map((each, at) => session(each, `Extra ${at}`, 300 - at)),
				],
			},
			selections: SELECTIONS.map((selection) => ({ selection, workspace: pi, rows: rows.get(selection) ?? [] })),
			serve: [asks(ask), models(providers), noLimits],
			answers: () => null,
			builtIns: ["things", "transcript", "mentions", "preferences"],
		},
		context,
	);
	page.render(
		<ViewHostProvider value={{ open: (target: Target, to?: unknown) => void opened.push([target, to]) }}>
			<PickUp />
		</ViewHostProvider>,
	);
	await waitFor(() => assert.ok(document.querySelector("[data-pickup]") !== null));
}

const text = (selector: string) => document.querySelector(selector)?.textContent ?? "";
const press = (key: string) =>
	document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const names = (attribute: string) =>
	[...document.querySelectorAll(`[${attribute}]`)].map((row) => row.getAttribute(attribute));

const ALL: Lists = {
	answered: [answered],
	first: [first],
	failed: [failed],
	working: [asking, busy],
	resting: [answered, first, failed, idle],
};

it("shows each session once: what waits as cards, then what works, then the rest", async () => {
	await screen(ALL, { ask: asking });
	await waitFor(() => assert.match(text("[data-pickup-card]"), /Asks you.*Which one\?.*It decides the rest\./));
	assert.equal(document.querySelector("[data-pickup-deck]")?.getAttribute("data-pickup-deck"), "4");
	assert.deepEqual(names("data-pickup-working"), [busy]);
	assert.deepEqual(names("data-pickup-earlier"), [idle]);
	assert.match(text("header"), /Four things wait for you\. One session is working\./);
});

it("goes through the cards with the arrows, both ways round, and opens one with Enter", async () => {
	await screen(ALL, { ask: asking });
	await waitFor(() => assert.match(text("[data-pickup-card]"), /Which one/));
	press("ArrowRight");
	await waitFor(() => assert.match(text("[data-pickup-card]"), /New answer.*Answered/));
	press("ArrowLeft");
	await waitFor(() => assert.match(text("[data-pickup-card]"), /Which one/));
	press("ArrowLeft");
	await waitFor(() => assert.match(text("[data-pickup-card]"), /Failed.*Broken/));
	press("Enter");
	await waitFor(() => assert.deepEqual(opened, [[{ kind: "workspace", workspace: failed }, { kind: "default" }]]));
});

it("reads the lists' next pages as the cards and Show more get there", async () => {
	const many = (kind: string) => Array.from({ length: 70 }, (_, at) => ids.workspace(`${kind}-${at}`));
	const [answers, rest] = [many("answer"), many("rest")];
	await screen({ answered: answers, resting: rest }, { extra: [...answers, ...rest] });
	const count = () => Number(document.querySelector("[data-pickup-deck]")?.getAttribute("data-pickup-deck"));
	await waitFor(() => assert.ok(count() > 0));
	assert.ok(count() < 70);
	assert.match(text("header"), /\d+\+ things wait/);
	press("ArrowLeft");
	await waitFor(() => assert.equal(count(), 70));
	assert.equal(names("data-pickup-earlier").length, 6);
	await waitFor(() => {
		[...document.querySelectorAll("button")].find((each) => each.textContent === "Show more")?.click();
		assert.equal(names("data-pickup-earlier").length, 70);
	});
});

it("puts a session away as it was last active", async () => {
	await screen({ answered: [answered], resting: [answered] });
	const dismiss = await waitFor(() => {
		const button = [...document.querySelectorAll("button")].find((each) => each.textContent === "Dismiss");
		assert.ok(button !== undefined);
		return button;
	});
	dismiss.click();
	await waitFor(() => {
		const set = page.log.calls.map(({ args }) => args as { readonly mark?: string }).find(({ mark }) => mark);
		assert.deepEqual(set, { workspace: answered, row: answered, mark: PutAway.name, value: 800 });
	});
});

it("says so when nothing waits, and when there is no session at all", async () => {
	await screen({ resting: [idle] });
	await waitFor(() => assert.match(text("[data-pickup-note]"), /All caught up/));
	await page.close(context);
	await screen({});
	await waitFor(() => assert.match(text("[data-pickup-note]"), /Nothing here yet/));
});

it("shows a guest of a place below no lists, and the way to Pi's Home", async () => {
	await screen(ALL, { ask: asking, guest: true });
	assert.equal(document.querySelector("[data-pickup]")?.getAttribute("data-pickup"), "guest");
	assert.match(document.querySelector("[data-pickup] a")?.getAttribute("href") ?? "", /app=pi\.home\.app/);
	assert.equal(document.querySelector("[data-pickup-card]"), null);
});

it("sends someone without a model to Pi's Home", async () => {
	await screen({}, { providers: 0 });
	await waitFor(() => assert.match(text("[data-pickup-note]"), /Connect a model first/));
	assert.match(document.querySelector("[data-pickup-note] a")?.getAttribute("href") ?? "", /app=pi\.home\.app/);
	assert.equal(document.querySelector("[data-pickup-new]"), null);
});
