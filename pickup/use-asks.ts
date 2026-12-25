// The requests the person can answer now, read again whenever their request inbox changes.

import { type RequestId, RequestInbox, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import type { Ask } from "./queue.ts";

const PAGE = 100;

/** The requests; `undefined` until the first answer, `error` when the last read failed. */
export function useAsks(): { readonly asks: readonly Ask[] | undefined; readonly error: string | undefined } {
	const hold = useHeld(RequestInbox, {}, ["revision"]);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const { overlap, error } = useAction(held);
	const [asks, setAsks] = useState<readonly Ask[]>();
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new revision is what asks for a new read
	useEffect(() => {
		if (held === undefined) return;
		let current = true;
		void overlap(async (ctx) => {
			const found: Ask[] = [];
			let after: RequestId | undefined;
			do {
				const page = await held.plain.actionablePage(
					{ limit: PAGE, ...(after === undefined ? {} : { after }) },
					ctx,
				);
				for (const { request, description, why, conversation, workspace, asker, raisedAt } of page.rows)
					found.push({
						kind: "ask",
						key: request,
						text: description,
						why,
						from: conversation?.session ?? (workspace satisfies WorkspaceId),
						asker,
						at: raisedAt,
					});
				after = page.next;
			} while (after !== undefined && current);
			return found;
		}).then((read) => {
			// A failed read keeps what was read before; with nothing before, the rest of the screen needn't wait.
			if (current) setAsks((before) => (read.kind === "done" ? read.value : (before ?? [])));
		});
		return () => {
			current = false;
		};
	}, [held, revision, overlap]);
	// Nothing to read for this reader: nothing asks them.
	const none = hold.kind === "unavailable" || hold.kind === "failed";
	return { asks: none ? NONE : asks, error: hold.kind === "failed" ? hold.error : error };
}

const NONE: readonly Ask[] = [];
