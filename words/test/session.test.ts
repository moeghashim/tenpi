// The last words on a real server with a session's real worker and a model that answers by script: they follow the
// conversation, only its readers get them, and they go with the session.

import assert from "node:assert/strict";
import { after, before, it } from "node:test";
import { setImmediate } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until, Workspace, withTicks } from "@earendil-works/pi-roam/v1";
import { callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import {
	owner,
	type PagePerson,
	person,
	refused,
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	testHarness,
	testServer,
	thingsStore,
	within,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";
import { LastWords, Reports, type Words } from "../own.ts";
import { Store } from "../server.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let server: TestServer;
let session: TestHarness;
before(async () => {
	server = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	session = await testHarness(server, { plugins: [ROOT] }, context);
});
after(async () => {
	try {
		await session?.close(context);
	} finally {
		await server?.close(context);
	}
});

const says = (text: string) => fauxAssistantMessage([fauxText(text)]);

/** `reader`'s last words once they are `done`, `act` done meanwhile. */
async function words(reader: PagePerson, act: () => Promise<unknown>, done: (words: Words) => boolean) {
	const page = await server.client(reader, context);
	const held = page.hold(LastWords, { session: session.session }, context);
	try {
		await act();
		await until(held.words, (now) => now != null && done(now), within("the last words", context));
		return { words: held.words.value as Words };
	} finally {
		held.release();
	}
}
const rows = () =>
	server.host.root(
		async (ctx) =>
			(await (await ctx.get(Store, {})).words.ofSession.page({ session: session.session }, 9, ctx)).items,
		context,
	);

it("follow the agent while it works, then give its answer", async () => {
	const boss = await owner(server, context);
	const page = await server.client(boss, context);
	const held = page.hold(LastWords, { session: session.session }, context);
	session.respond([
		fauxAssistantMessage([fauxText("I look at the cart."), fauxToolCall("nothing", {})], { stopReason: "toolUse" }),
		// The answer waits until the list shows the step.
		(async () => {
			await until(held.words, (now) => now?.text === "I look at the cart.", within("the step", context));
			return says("It asked the database **24 times**.");
		}) as never,
	]);
	const { words: last } = await words(
		boss,
		() => session.ask("Why is checkout slow?", context),
		({ text }) => text.startsWith("It asked"),
	);
	assert.deepEqual([last.text, last.by, last.asks], ["It asked the database 24 times.", "agent", false]);
	held.release();
});

it("give the question an answer ends in, until it is answered", async () => {
	const boss = await owner(server, context);
	session.respond([says("All tests pass. Shall I release it?")]);
	const asked = await words(
		boss,
		() => session.ask("Is it ready?", context),
		({ asks }) => asks,
	);
	assert.equal(asked.words.text, "Shall I release it?");
	session.respond([says("Released.")]);
	const answered = await words(
		boss,
		() => session.ask("Yes", context),
		({ text }) => text === "Released.",
	);
	assert.equal(answered.words.asks, false);
	assert.equal((await rows()).length, 1, "one row a session");
});

it("come back when the worker starts again, for a session from before the plugin", async () => {
	await server.host.root(async (ctx) => (await ctx.get(Store, {})).forget({ session: session.session }, ctx), context);
	assert.equal((await rows()).length, 0);
	const boss = await owner(server, context);
	const { words: last } = await words(
		boss,
		() => session.restart(context),
		() => true,
	);
	assert.equal(last.text, "Released.");
});

it("are for who may read the session's agent, not for everyone in the session", async () => {
	const boss = await owner(server, context);
	const ann = await person(server, { name: "Ann", in: [session.workspace], role: "viewer" }, context);
	const read = async (who: PagePerson) =>
		(await server.client(who, context)).get(LastWords, { session: session.session }, context);
	assert.equal(
		(
			await words(
				ann,
				async () => {},
				() => true,
			)
		).words.text,
		"Released.",
	);
	await refused(read(await person(server, { name: "Leo" }, context)), "forbidden");
	const access = await server.host.root(
		async (ctx) =>
			(await ctx.get(SessionAccess, { session: session.session, callerKey: callerKey(ann) })).answer.value
				?.agentThing,
		context,
	);
	assert.ok(access !== undefined);
	await server.host.root(
		async (ctx) => {
			const share = withTicks(await ctx.get(Workspace, { workspace: session.workspace }), "share");
			await share?.setRole({ party: { kind: "person", person: ann.person }, role: "none", thing: access }, ctx);
		},
		context,
		{ principal: boss },
	);
	await refused(read(ann), "forbidden");
});

it("are taken from a session's own worker only", async () => {
	const page = await server.client(await owner(server, context), context);
	await refused(page.get(Reports, {}, context), "forbidden");
	assert.deepEqual(session.errors, []);
});

it("go with the session", async () => {
	assert.equal((await rows()).length, 1);
	const store = await thingsStore(server.host, context);
	await store.removeWorkspace({ workspace: session.workspace }, context);
	// The clean-up follows the removal.
	while ((await rows()).length > 0) await setImmediate();
});
