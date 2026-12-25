// What waits for the person, in the order the cards come: questions first, since an agent stands still until one is
// answered, then new answers and failures, the latest first.

import type { EpochMs, RequestId, SelectionRow, SessionId, WorkspaceId } from "@earendil-works/pi-roam/v1";

export type SessionRow = SelectionRow<WorkspaceId>;

/** A request the person can answer now. */
export type Ask = {
	readonly kind: "ask";
	readonly key: RequestId;
	readonly text: string;
	readonly why: string;
	/** The session that asks, and else the place it is asked for. */
	readonly from: SessionId | WorkspaceId;
	readonly asker: string;
	readonly at: EpochMs;
};

/** A session with an answer the person hasn't seen, or whose run failed. */
export type News = {
	readonly kind: "answer" | "failed";
	readonly key: WorkspaceId;
	readonly row: SessionRow;
	readonly at: EpochMs;
};

export type Item = Ask | News;

/** The session an item is about. */
export const sessionIn = (item: Item): WorkspaceId => (item.kind === "ask" ? item.from : item.key);

export function queueOf(
	asks: readonly Ask[],
	answered: readonly SessionRow[],
	failed: readonly SessionRow[],
): readonly Item[] {
	const asking = new Set<WorkspaceId>(asks.map(({ from }) => from));
	const news = new Map<WorkspaceId, News>();
	for (const [kind, rows] of [
		["answer", answered],
		["failed", failed],
	] as const)
		for (const row of rows)
			if (!asking.has(row.row)) news.set(row.row, { kind, key: row.row, row, at: row.touchedAt });
	const latest = (a: Item, b: Item) => b.at - a.at;
	return [...[...asks].sort(latest), ...[...news.values()].sort(latest)];
}

/** Where the person is in the queue: at the item they had, else at the one now in its place. */
export function placeOf(
	items: readonly Item[],
	had: { readonly key: string; readonly at: number } | undefined,
): number {
	const same = items.findIndex(({ key }) => key === had?.key);
	return same >= 0 ? same : Math.max(0, Math.min(had?.at ?? 0, items.length - 1));
}
