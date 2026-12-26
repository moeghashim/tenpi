// The worker's part: after each message of the main conversation it tells the server the newest one that says something.
// A change only wakes it; what it reads then decides, so nothing is missed. It only watches, beside the agent's work, and
// a failure is reported, never thrown at it. After Mert Deveci's Beautiful Roam (MIT, see THIRD-PARTY-NOTICES.md).

import { awaitWithContext, type Context, contribute, defineFacet, reportError } from "@earendil-works/pi-roam/v1";
import { WorkerRuntime } from "@earendil-works/pi-roam/v1/worker";
import { Reports, type Words } from "./own.ts";
import { conversationId, SessionHarness, SessionSettings } from "./pi.worker.ts";
import { wordsPlugin } from "./plugin.ts";
import { counts, lastWords } from "./reading.ts";

/** How far back to look for words: past a long run of steps. */
const PAGE = 40;
const PAGES = 5;
/** A report that failed (the server restarts) is tried again after this, so often. */
const AGAIN = 5000;
const TRIES = 5;

export default defineFacet((host) => {
	contribute(host, wordsPlugin.id("reporter"), (part) => {
		const runtime = part.registry(WorkerRuntime);
		const harness = part.registry(SessionHarness);
		const settings = part.registry(SessionSettings);

		/** The main conversation's last words; none while it can't be read. */
		const read = async (context: Context): Promise<Words | undefined> => {
			const [open, known] = [harness.value, settings.value];
			if (open === undefined || open.closing || !known?.known || known.ended) return undefined;
			const conversation = await open.durable.conversation(conversationId(known.main), context);
			if (conversation === undefined) return undefined;
			const entries = [];
			let cursor: Parameters<typeof conversation.entries>[2];
			for (let page = 0; page < PAGES; page++) {
				const { items, next } = await conversation.entries({ order: "descending" }, PAGE, cursor, context);
				entries.push(...items);
				const words = lastWords(entries);
				if (words !== undefined || next === undefined) return words;
				cursor = next;
			}
			return undefined;
		};

		part.onLive(async (context) => {
			let changed = Promise.withResolvers<void>();
			let entries: { detach(): void } | undefined;
			const follow = () => {
				entries?.detach();
				entries = harness.value?.durable.observeCommits({
					advance: ({ changes }) => {
						// A streamed answer commits over and over and says nothing new until its entry is there.
						if (changes.some((change) => change.type === "entry" && counts(change.value))) changed.resolve();
					},
					end: () => {},
				});
				changed.resolve();
			};
			const watches = [await harness.watch(context), await settings.watch(context)] as const;
			watches[0].start(async () => follow());
			watches[1].start(async () => changed.resolve());
			follow();
			let told = "";
			let failures = 0;
			let again: ReturnType<typeof setTimeout> | undefined;
			try {
				for (;;) {
					await awaitWithContext(changed.promise, context);
					changed = Promise.withResolvers();
					try {
						const words = await read(context);
						const text = JSON.stringify(words);
						if (words === undefined || text === told) continue;
						await runtime.value.host.root(
							async (ctx) => (await ctx.get(Reports, {})).report(words, ctx),
							context,
						);
						told = text;
						failures = 0;
					} catch (error) {
						if (context.abortSignal?.aborted || harness.value?.closing) continue;
						if (++failures < TRIES) {
							clearTimeout(again);
							again = setTimeout(() => changed.resolve(), AGAIN);
						} else reportError("words: a session's last words were not kept", error, context);
					}
				}
			} catch (error) {
				if (!context.abortSignal?.aborted) throw error;
			} finally {
				clearTimeout(again);
				entries?.detach();
				await Promise.all(watches.map((watch) => watch.stop()));
			}
		});
	});
});
