// A session's row in the sidebar on two lines: its tile, its name with the time and state Pi or Threads draws, and what
// was said last. It stands in the row's end, where Pi draws the time; the styles make the row one grid of all its parts.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type ComponentType, useLayoutEffect, useRef } from "react";
import { type Facts, markOf, type RailRow } from "./pi.web.ts";
import styles from "./rail-line.module.css";
import { useTenpi } from "./theme-now.ts";
import { Tile } from "./tile.tsx";
import { useTiles } from "./tiles.tsx";
import { useLine } from "./use-line.ts";

type Part = ComponentType<{ readonly row: RailRow }>;

/** The row's line and mark over Pi's own (`Time`, `Mark`), which show alone in Pi's own look. */
export function railLine(Time: Part, Mark: Part): { readonly line: Part; readonly mark: Part } {
	function SessionLine({ row }: { readonly row: RailRow }) {
		const tenpi = useTenpi();
		if (!tenpi || row.kind !== "workspace" || row.presence.kind !== "present") return <Time row={row} />;
		return <Lines facts={row.presence} Mark={Mark} row={row} session={row.workspace} Time={Time} />;
	}
	function SessionMark({ row }: { readonly row: RailRow }) {
		return useTenpi() ? null : <Mark row={row} />;
	}
	return { line: SessionLine, mark: SessionMark };
}

function Lines({
	row,
	session,
	facts,
	Time,
	Mark,
}: {
	readonly row: RailRow;
	readonly session: WorkspaceId;
	readonly facts: Facts;
	readonly Time: Part;
	readonly Mark: Part;
}) {
	const line = useLine(session, facts);
	const tiles = useTiles();
	const own = useRef<HTMLSpanElement>(null);
	const empty = line?.text === "";
	useLayoutEffect(() => (own.current === null ? undefined : layRow(own.current)), []);
	useLayoutEffect(() => {
		own.current?.closest("[data-tenpi-row]")?.toggleAttribute("data-tenpi-wordless", empty);
	}, [empty]);
	const mark = markOf(facts);
	const working = mark === "working";
	return (
		<span className={styles.lines} ref={own}>
			<Tile className={styles.tile} id={session} working={working} />
			<span className={styles.state}>
				<Time row={row} />
				{mark === "idle" || (working && tiles) ? null : <Mark row={row} />}
			</span>
			<span className={styles.words} data-tenpi-words="" data-tone={line?.tone} dir="auto">
				{line?.text}
			</span>
		</span>
	);
}

/**
 * Makes the row around `lines` the grid: `data-tenpi-row` on the row (Threads' own, or Pi's line), `data-tenpi-through`
 * on each box between, which has none of its own then. Before the row is painted, so it never changes its height.
 */
function layRow(lines: HTMLElement): () => void {
	const row = lines.closest("[data-threads-row]") ?? lines.closest(":has(> [data-coding-row])");
	if (row === null) return () => {};
	const through: Element[] = [];
	for (let at = lines.parentElement; at !== null && at !== row; at = at.parentElement) through.push(at);
	const list = row.hasAttribute("data-threads-row") ? "threads" : "pi";
	row.setAttribute("data-tenpi-row", list);
	for (const each of through) each.setAttribute("data-tenpi-through", "");
	return () => {
		row.removeAttribute("data-tenpi-row");
		row.removeAttribute("data-tenpi-wordless");
		for (const each of through) each.removeAttribute("data-tenpi-through");
	};
}
