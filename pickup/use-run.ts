// What a session's agents are at, or why they stopped: its main conversation's run, or else one of its subagents'.

import { idOf, sessionOf, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useThing, useThings } from "@earendil-works/pi-roam/v1/web";
import { AgentKind } from "./pi-agent.ts";

const RUNS = ["conversations", "main"] as const;

/** The run of `workspace`'s session of kind `kind`; none while it loads, for a reader who may not see it, or without one. */
export function useRun<K extends "busy" | "failed">(workspace: WorkspaceId, kind: K) {
	const session = sessionOf(workspace);
	const listed = useThings(session, { kind: AgentKind });
	const nearest = listed.kind === "ready" ? listed.rows.at(-1) : undefined;
	// A row from above is no session's agent.
	const own = nearest?.from === null ? idOf(AgentKind, nearest) : undefined;
	const hold = useThing(AgentKind, session, own, RUNS);
	if (hold.kind !== "ready") return undefined;
	const { conversations, main } = hold.held.data;
	const runs = conversations.rows.filter(({ run }) => run.kind === kind);
	const run = (runs.find(({ conversation }) => conversation === main) ?? runs[0])?.run;
	return run as Extract<NonNullable<typeof run>, { readonly kind: K }> | undefined;
}
