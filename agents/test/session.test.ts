// The plugin on a real server with a real session's worker and a model that answers by script: what it keeps of each
// subagent, who gets it, and that it goes with the session.

import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
	type Context,
	BACKGROUND_CONTEXT as context,
	type PiRoamPrincipal,
	Workspace,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import {
	owner,
	person,
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	testHarness,
	testServer,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";
import { type Detail, Details, Reports } from "../own.ts";
import { SessionRemoved } from "../pi.server.ts";
import { Store } from "../server.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let t: TestServer;
let h: TestHarness;
beforeEach(async () => {
	t = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	h = await testHarness(t, { plugins: [ROOT, SUBAGENTS], settings: "agent thing" }, context);
});
afterEach(async () => {
	try {
		await h?.close(context);
	} finally {
		await t?.close(context);
	}
});
const SUBAGENTS = fileURLToPath(
	new URL("../../node_modules/@earendil-works/pi-roam/plugins/subagents", import.meta.url),
);

/** The model: each agent answers by what it is asked last. */
function model(answers: Readonly<Record<string, ReturnType<typeof fauxAssistantMessage>>>) {
	const step = ({ messages }: { readonly messages: readonly { role: string; content: unknown }[] }) => {
		const words = JSON.stringify(messages.at(-1));
		const found = Object.entries(answers).find(([sign]) => words.includes(sign));
		return found?.[1] ?? fauxAssistantMessage([fauxText("ok")]);
	};
	h.respond(Array.from({ length: 60 }, () => step as never));
}
const says = (text: string) => fauxAssistantMessage([fauxText(text)]);
const script = (code: string) => fauxAssistantMessage([fauxToolCall("codemode", { code })], { stopReason: "toolUse" });
const spawn = (args: object) => `await tools.pi__subagents__tools__spawn(${JSON.stringify(args)});`;

const kept = (as?: PiRoamPrincipal) =>
	t.host.root(
		async (ctx) =>
			as === undefined
				? (await (await ctx.get(Store, {})).details.ofSession.page({ session: h.session }, 50, ctx)).items
				: ((await ctx.get(Details, { session: h.session })).details.value as readonly Detail[]),
		context,
		as === undefined ? undefined : { principal: as },
	);

async function settled(done: (details: readonly Detail[]) => boolean): Promise<readonly Detail[]> {
	for (;;) {
		const details = await kept();
		if (done(details)) return details;
		await new Promise((resolve) => setTimeout(resolve, 50));
	}
}
const byTask = (details: readonly Detail[], task: string) => details.find((each) => each.task?.text === task);

it("keeps the task, what was asked since and the answer, from scripts too", async () => {
	model({
		"start two": script(
			`${spawn({ name: "a", task: "count files" })} return ${spawn({ name: "b", task: "check links", once: true })}`,
		),
		"count files": says("There are 12. All fine."),
		"check links": says("No dead links."),
		"write again": script('await tools.pi__subagents__tools__send({ to: "a", message: "count folders" }); return 1;'),
		"count folders": says("There are 3."),
	});
	await h.ask("start two", context);
	const first = await settled((all) => all.length === 2 && all.every(({ result }) => result !== null));
	assert.equal(byTask(first, "count files")?.result?.text, "There are 12. All fine.");
	assert.equal(byTask(first, "check links")?.result?.text, "No dead links.", "a waiting call's too");
	assert.ok((byTask(first, "count files")?.took ?? -1) >= 0);
	await h.ask("write again", context);
	const then = await settled((all) => byTask(all, "count files")?.result?.text === "There are 3.");
	assert.equal(byTask(then, "count files")?.message?.text, "count folders");
	assert.deepEqual(h.errors, []);
});

it("fills in subagents from before it knew of them, when the worker starts again", async () => {
	model({ start: script(spawn({ name: "a", task: "old work" })), "old work": says("Old answer.") });
	await h.ask("start", context);
	await settled((all) => all[0]?.result !== null && all.length === 1);
	await t.host.root(async (ctx) => (await ctx.get(Store, {})).forget({ session: h.session }, ctx), context);
	assert.equal((await kept()).length, 0);
	await h.restart(context);
	const [found] = await settled((all) => all.length === 1);
	assert.deepEqual([found?.task?.text, found?.result?.text], ["old work", "Old answer."]);
});

it("gives it to who may read the session's agent, not to everyone in the session, and never to a worker", async () => {
	model({ start: script(spawn({ name: "a", task: "secret work" })), "secret work": says("Secret answer.") });
	await h.ask("start", context);
	await settled((all) => all[0]?.result !== null && all.length === 1);
	const boss = await owner(t, context);
	const ann = await person(t, { name: "Ann", in: [h.workspace], role: "viewer" }, context);
	const leo = await person(t, { name: "Leo" }, context);
	assert.equal((await kept(boss))[0]?.result?.text, "Secret answer.");
	assert.equal((await kept(ann))[0]?.task?.text, "secret work");
	await assert.rejects(kept(leo), /Read on this session/);
	await assert.rejects(kept({ kind: "worker", session: h.session }), /Read on this session/);

	const access = await t.host.root(
		async (ctx) =>
			(await ctx.get(SessionAccess, { session: h.session, callerKey: callerKey(ann) })).answer.value?.agentThing,
		context,
	);
	assert.ok(access !== undefined);
	await t.host.root(
		async (ctx) => {
			const share = withTicks(await ctx.get(Workspace, { workspace: h.workspace }), "share");
			await share?.setRole({ party: { kind: "person", person: ann.person }, role: "none", thing: access }, ctx);
		},
		context,
		{ principal: boss },
	);
	await assert.rejects(kept(ann), /Read on this session/, "None on the agent alone");
	const there = await t.host.root(
		async (ctx) => (await ctx.get(Workspace, { workspace: h.workspace })).info.value?.name,
		context,
		{ principal: ann },
	);
	assert.ok(there !== undefined, "she is still in the session");
});

it("takes reports from a session's worker alone, for its own session", async () => {
	const report = (principal: PiRoamPrincipal) =>
		t.host.root(
			async (ctx) =>
				(await ctx.get(Reports, {})).report(
					{ conversation: "9" as Detail["conversation"], task: { text: "x", cut: false } },
					ctx,
				),
			context,
			{ principal },
		);
	await assert.rejects(report(await owner(t, context)), /worker only/);
	await report({ kind: "worker", session: "another" as typeof h.session });
	assert.equal((await kept()).length, 0);
});

it("goes with the session", async () => {
	model({ start: script(spawn({ name: "a", task: "work" })) });
	await h.ask("start", context);
	await settled((all) => all.length === 1);
	await t.host.root(async (ctx) => {
		for (const step of (await steps(ctx)).value) await step(h.session, ctx);
	}, context);
	assert.equal((await kept()).length, 0);
});
const steps = (ctx: Context) => t.host.registry(SessionRemoved, ctx);
