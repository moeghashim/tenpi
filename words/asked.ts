// What asks the person now, by session: the questions of Pi's cards and every other request they can answer, read once
// for the page and again whenever their inbox changes. So a question is there as soon as it is asked and gone once it is
// answered, also for a session whose worker isn't running.

import { type RequestId, RequestInbox } from "@earendil-works/pi-roam/v1";
import { useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect } from "react";
import { kept } from "./kept.ts";
import { shortened } from "./plain.ts";

const PAGE = 100;
const Asked = kept<ReadonlyMap<string, string>>(new Map());

/** What session `session` asks the person; none while it asks nothing. */
export const useAsked = (session: string) => Asked.use((asked) => asked.get(session));

/** Follows the person's inbox for the page's life. */
export function AskedHold() {
	const hold = useHeld(RequestInbox, {}, ["revision"]);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const { overlap } = useAction(held);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new revision is what asks for a new read
	useEffect(() => {
		if (held === undefined) return;
		let current = true;
		void overlap(async (ctx) => {
			const found = new Map<string, { readonly text: string; readonly at: number }>();
			let after: RequestId | undefined;
			do {
				const page = await held.plain.actionablePage(
					{ limit: PAGE, ...(after === undefined ? {} : { after }) },
					ctx,
				);
				for (const { conversation, workspace, description, raisedAt } of page.rows) {
					const session = conversation?.session ?? workspace;
					if (raisedAt >= (found.get(session)?.at ?? 0))
						found.set(session, { text: shortened(description), at: raisedAt });
				}
				after = page.next;
			} while (after !== undefined && current);
			return found;
		}).then((read) => {
			if (current && read.kind === "done")
				Asked.set(new Map([...read.value].map(([session, { text }]) => [session, text])));
		});
		return () => {
			current = false;
		};
	}, [held, revision, overlap]);
	return null;
}
