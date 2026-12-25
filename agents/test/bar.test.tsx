// The bar and its list on page stand-ins: the rows and their words, what opens in place, what its buttons call, and what
// a reader without a tick or without the details gets.

import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	allow,
	constant,
	BACKGROUND_CONTEXT as context,
	deny,
	type SessionId,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import {
	type PageStandIns,
	pageStandIns,
	type StandIn,
	standIn,
	standInValue,
} from "@earendil-works/pi-roam/v1/testing/page";
import { waitFor, within } from "@testing-library/dom";
import { AgentsBar } from "../bar.tsx";
import { type Detail, Details } from "../own.ts";
import { ProviderModels } from "../pi.ts";
import { OpenConversationProvider } from "../pi.web.ts";
import { AgentKind } from "../pi-agent.ts";
import type { Agent } from "../words.ts";

const session = ids.workspace("s1") as WorkspaceId & SessionId;
const thing = ids.thing("agent", AgentKind);
const OPUS = { provider: "p1", model: "opus-5", thinking: "off" } as const;

let page: PageStandIns;
const opened: string[] = [];
afterEach(() => {
	opened.length = 0;
	return page.close(context);
});

const agent = (key: number, name: string, run: Agent["run"], more: Partial<Agent> = {}): Agent => ({
	conversation: String(key) as ConversationKey,
	name,
	model: OPUS,
	location: null,
	run,
	lastActivityAt: (1_000_000 + key) as Agent["lastActivityAt"],
	forked: false,
	...more,
});
const busy = (step: object, rounds = 0): Agent["run"] =>
	({ kind: "busy", work: { startedAt: Date.now() - 65_000, rounds, step } }) as Agent["run"];

const AGENTS = [
	agent(2, "tests", busy({ kind: "tools", names: ["bash"] }, 3)),
	agent(3, "links", { kind: "idle" }, { forked: true, model: { ...OPUS, model: "haiku-5" } }),
	agent(4, "deploy", { kind: "failed", reason: "model_error", detail: "401 Invalid key" }),
	agent(5, "docs", { kind: "stopped", reason: "aborted" }),
];
const detail = (key: number, more: Partial<Detail>): Detail => ({
	conversation: String(key) as ConversationKey,
	task: { text: `Task ${key}`, cut: false },
	message: null,
	result: null,
	took: null,
	...more,
});
const KEPT = [
	detail(2, {}),
	detail(3, { result: { text: "## Links\n\n**All** 40 links work. More.", cut: true }, took: 75_000 }),
	detail(5, {}),
];

type Shown = { ticks?: readonly string[]; archived?: readonly Agent[]; kept?: readonly Detail[] | "denied" };

async function bar(agents: readonly Agent[], { ticks = ["read", "archive"], archived = [], kept = KEPT }: Shown = {}) {
	const list = <T,>(rows: readonly T[]) => ({ rows: [...rows], moreAfter: false });
	const subagents = standInValue(list(agents));
	const refuse = async () => {
		throw new Error("not asked here");
	};
	const agentThing = standIn(AgentKind, ({ self, answer }) => ({
		conversations: constant(list([{ ...agent(1, "", { kind: "idle" }) }])),
		settings: constant(list([])),
		subagents: subagents.watch(self),
		archivedSubagents: constant(list(archived)),
		main: constant("1" as ConversationKey),
		model: constant(OPUS),
		location: constant(null),
		setModel: refuse,
		moveLocation: refuse,
		setCompaction: refuse,
		setMain: refuse,
		addAgent: refuse,
		setTools: refuse,
		archiveAgent: (args, ctx) => answer("archiveAgent", args, ctx),
	}));
	const others: StandIn = {
		serve: (host) => {
			host.serve(Details, () => ({ details: constant(kept === "denied" ? [] : [...kept]) }), {
				admit: () => constant(kept === "denied" ? deny("no") : allow({})),
			});
			host.serve(ProviderModels, refuse as never, { admit: () => constant(deny("no")) });
		},
	};
	page = await pageStandIns(
		{
			as: { person: ids.person("anna"), name: "Anna", owner: true },
			tree: {
				workspace: ids.workspace("pi"),
				kind: ids.kind("pi.things.pi"),
				name: "Pi",
				children: [
					{
						workspace: session,
						kind: ids.kind("pi.sessions.session"),
						name: "Session",
						things: [{ thing, kind: AgentKind.name, name: "Agent", ticks }],
					},
				],
			},
			serve: [agentThing, others],
			answers: () => null,
			builtIns: ["things", "transcript"],
		},
		context,
	);
	page.render(
		<OpenConversationProvider value={(conversation) => void opened.push(conversation)}>
			<AgentsBar session={session} />
		</OpenConversationProvider>,
	);
	return { set: (now: readonly Agent[]) => subagents.set(list(now)) };
}

const chip = () => page.screen.findByRole("button", { name: /^Subagents|^only/ });
const row = (name: string) => {
	const found = document.querySelector<HTMLElement>(`[data-agents-row="${name}"]`);
	assert.ok(found !== null, `no row ${name}`);
	return found;
};
const line = (name: string) => row(name).querySelector("[data-agents-line]")?.textContent;
const press = (name: string) => page.user.click(row(name).querySelector("button[aria-expanded]") as HTMLElement);
const calls = () => page.log.calls.filter(({ method }) => method === "archiveAgent").map(({ args }) => args);
async function open() {
	await page.user.click(await chip());
	await page.screen.findByRole("dialog");
	await waitFor(() => assert.ok(document.querySelector("[data-agents-row]") !== null));
}

it("counts on the chip, and says in each row what is so", async () => {
	await bar(AGENTS);
	assert.equal((await chip()).getAttribute("aria-label"), "Subagents: 1 running, 1 failed");
	await open();
	const groups = [...document.querySelectorAll("[data-subagents-group]")];
	assert.deepEqual(
		groups.map((group) => group.getAttribute("data-subagents-group")),
		["failed", "running", "done"],
	);
	await waitFor(() => assert.equal(line("links"), "All 40 links work."));
	assert.equal(line("tests"), "Running a command · 3 rounds");
	assert.equal(line("deploy"), "The model provider refused the sign-in");
	assert.equal(line("docs"), "Stopped before it finished");
	assert.match(row("links").textContent ?? "", /haiku-5/);
	assert.doesNotMatch(row("tests").textContent ?? "", /opus-5/);
});

it("opens one row at a time, and shows only what is known", async () => {
	await bar(AGENTS);
	await open();
	await press("links");
	const links = within(row("links"));
	await links.findByText("Task 3");
	assert.ok(links.getByRole("region", { name: "Result" }).querySelector("strong") !== null, "Markdown drawn");
	links.getByText("The rest is in the transcript.");
	links.getByText("1m 15s");
	await press("deploy");
	await waitFor(() => assert.ok(row("links").querySelector("[data-agents-details]") === null));
	const deploy = within(row("deploy"));
	deploy.getByText("401 Invalid key");
	for (const unknown of ["Asked", "Took", "Folder", "Result"]) assert.ok(deploy.queryByText(unknown) === null);
});

it("opens the transcript, and archives", async () => {
	await bar(AGENTS);
	await open();
	await press("links");
	await page.user.click(await within(row("links")).findByRole("button", { name: "Archive" }));
	await waitFor(() => assert.deepEqual(calls(), [{ conversation: "3", archived: true }]));
	await page.user.click(await page.screen.findByRole("button", { name: "Archive all" }));
	await waitFor(() => assert.equal(calls().length, 3));
	await press("tests");
	await page.user.click(await within(row("tests")).findByRole("button", { name: "Open transcript" }));
	assert.deepEqual(opened, ["2"]);
	await waitFor(() => assert.ok(page.screen.queryByRole("dialog") === null));
});

it("restores from the fold", async () => {
	await bar(AGENTS, { archived: [agent(9, "old", { kind: "idle" })] });
	await open();
	await page.user.click(await page.screen.findByRole("button", { name: "Archived" }));
	await waitFor(() => row("old"));
	await press("old");
	await page.user.click(await within(row("old")).findByRole("button", { name: "Restore" }));
	await waitFor(() => assert.deepEqual(calls(), [{ conversation: "9", archived: false }]));
});

it("offers no Archive without the tick, and no texts to who may not read them", async () => {
	await bar(AGENTS, { ticks: ["read"], kept: "denied" });
	await open();
	await waitFor(() => assert.equal(line("links"), "Finished"));
	await press("links");
	await within(row("links")).findByRole("button", { name: "Open transcript" });
	assert.ok(page.screen.queryByRole("button", { name: /Archive( |$)/ }) === null);
	assert.ok(page.screen.queryByText("Task 3") === null);
});

it("filters by name past eight, and names a single one on the chip", async () => {
	const shown = await bar(Array.from({ length: 20 }, (_, at) => agent(at + 2, `agent ${at}`, { kind: "idle" })));
	await open();
	await page.user.type(page.screen.getByPlaceholderText("Filter by name"), "agent 17");
	await waitFor(() => assert.equal(document.querySelectorAll("[data-agents-row]").length, 1));
	assert.ok(page.screen.queryByRole("button", { name: "Archive all" }) === null);
	await page.user.keyboard("{Escape}");
	await waitFor(() => assert.ok(page.screen.queryByRole("dialog") === null));
	const last = await chip();
	assert.ok(document.activeElement === last);
	shown.set([agent(2, "only one", { kind: "idle" })]);
	await waitFor(() =>
		assert.equal(document.querySelector("[data-subagents-summary]")?.getAttribute("aria-label"), "only one"),
	);
	shown.set([]);
	await waitFor(() => assert.ok(document.querySelector("[data-subagents-bar]") === null));
});
