// The worker's part: it tells the server what the session's subagents were asked and what came of it, from their own
// conversations. It only watches: every report runs beside the agents' work, one at a time, and a failure is reported,
// never thrown at them. Installing the extension follows Dan Bachelder's Threads (MIT, see THIRD-PARTY-NOTICES.md).

import { type Context, contribute, defineFacet, reportError, until } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { defineExtension, GenerationTask, hook, ToolTask, WorkerRuntime } from "@earendil-works/pi-roam/v1/worker";
import { ASKED_MAX, type Change, Reports } from "./own.ts";
import {
	conversationId,
	conversationKey,
	HarnessPlugins,
	SEND_TOOL,
	SessionHarness,
	SessionSettings,
	SPAWN_TOOL,
} from "./pi.worker.ts";
import { agentsPlugin } from "./plugin.ts";
import { excerpt, firstAsk, lastTurn } from "./reading.ts";

export default defineFacet((host) => {
	contribute(host, agentsPlugin.id("watch"), (part) => {
		const runtime = part.registry(WorkerRuntime);
		const harness = part.registry(SessionHarness);
		const settings = part.registry(SessionSettings);
		const agent = (key: ConversationKey) => {
			const known = settings.value;
			const own = known?.known === true ? known.conversations.get(key) : undefined;
			return own?.name === undefined ? undefined : own;
		};

		/** What was last told of each, as text: told once. */
		const told = new Map<ConversationKey, string>();
		const tell = async (change: Change, context: Context) => {
			const text = JSON.stringify(change);
			if (told.get(change.conversation) === text) return;
			await runtime.value.host.root(async (ctx) => (await ctx.get(Reports, {})).report(change, ctx), context);
			told.set(change.conversation, text);
		};

		/** Reads the subagent's conversation and tells what it says; `took` as the end of a run gives it. */
		const read = async (key: ConversationKey, took: number | null | undefined, context: Context) => {
			const open = harness.value;
			if (open === undefined || open.closing) return;
			const conversation = await open.durable.conversation(conversationId(key), context);
			const first =
				conversation && (await firstAsk(conversation, after(agent(key)?.forkedAt as number | undefined), context));
			if (conversation === undefined || first === undefined) return;
			const turn = await lastTurn(conversation, first.entry, context);
			await tell({ conversation: key, task: first.ask, ...turn, ...(took === undefined ? {} : { took }) }, context);
		};

		let live: Context | undefined;
		let last: Promise<void> = Promise.resolve();
		/** Runs `job` after the ones before it, away from the agents' work, for as long as this part lives. */
		const later = (job: (context: Context) => Promise<void>) => {
			last = last.then(async () => {
				if (live === undefined || live.abortSignal?.aborted === true) return;
				const context = live;
				await job(context).catch((error: unknown) => {
					if (context.abortSignal?.aborted !== true && harness.value?.closing !== true)
						reportError("agents: a subagent's details were not kept", error, context);
				});
			});
			return last;
		};

		part.onLive(async (context) => {
			live = context;
		});
		// The subagents from before this worker, or before the plugin: once for each harness it opens.
		part.on(harness, async ({ value }, context) => {
			if (value === undefined) return;
			live ??= context;
			const known = await until(settings, (now) => now !== undefined, context);
			if (known?.known !== true) return;
			for (const [key, { name }] of known.conversations)
				if (name !== undefined) void later((ctx) => read(key, undefined, ctx));
		});
		part.contribute(HarnessPlugins, [
			defineExtension({
				name: agentsPlugin.id("watch"),
				hooks: [
					hook(ToolTask, {
						// The request itself, also for a subagent that never got to run; its own conversation says the rest.
						afterTool: (call, { details }) => {
							const { task, message, to } = call.arguments;
							const asked = call.name === SPAWN_TOOL ? { task } : call.name === SEND_TOOL ? { message } : {};
							const [[field, text] = []] = Object.entries(asked);
							const conversation = (details as { readonly conversation?: ConversationKey } | undefined)
								?.conversation;
							if (field !== undefined && typeof text === "string" && conversation !== undefined && to !== "main")
								void later((ctx) => tell({ conversation, [field]: excerpt(text, ASKED_MAX) }, ctx));
							return undefined;
						},
					}),
					hook(GenerationTask, {
						beforeRequest: ({ messages }, api) => {
							const key = conversationKey(api.conversationId);
							// Something new was asked: a round's own requests end in its tools' results.
							if (messages.at(-1)?.role === "user" && agent(key) !== undefined)
								void later((ctx) => read(key, null, ctx));
							return undefined;
						},
						onRunEnd: async (end, api, context) => {
							const key = conversationKey(api.conversationId);
							if (agent(key) === undefined) return;
							const now = Date.now();
							const first = end.first === undefined ? undefined : await api.entry(end.first, context);
							const began = first?.model?.[0]?.timestamp;
							void later((ctx) => read(key, began === undefined ? null : Math.max(0, now - began), ctx));
						},
					}),
				],
			}),
		]);
	});
});

/** The entry after `fork`: where a fork's own part starts. */
const after = (fork: number | undefined) =>
	(fork === undefined ? undefined : fork + 1) as Parameters<typeof firstAsk>[1];
