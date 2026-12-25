// What the page reads: the session's agent, the details kept of its subagents, and the models' names.

import { idOf, type SessionId } from "@earendil-works/pi-roam/v1";
import { useHeld, useHeldEach, useThing, useThings } from "@earendil-works/pi-roam/v1/web";
import { useMemo } from "react";
import { type Detail, Details } from "./own.ts";
import { ProviderModels } from "./pi.ts";
import { AgentKind } from "./pi-agent.ts";
import type { Agent } from "./words.ts";

/** The session's own agent, reading `read`. */
export function useAgent<const R extends readonly ("subagents" | "archivedSubagents" | "conversations" | "main")[]>(
	session: SessionId,
	read: R,
) {
	const listed = useThings(session, { kind: AgentKind });
	const nearest = listed.kind === "ready" ? listed.rows.at(-1) : undefined;
	// A row from above is no session's agent.
	const own = nearest?.from === null ? idOf(AgentKind, nearest) : undefined;
	const hold = useThing(AgentKind, session, own, read);
	if (listed.kind === "failed") return listed;
	if (listed.kind === "unavailable" || (listed.kind === "ready" && own === undefined))
		return { kind: "unavailable", why: undefined } as const;
	return hold;
}

const DETAILS = ["details"] as const;
const NO_DETAILS: ReadonlyMap<string, Detail> = new Map();

/** What is kept of the session's subagents, by conversation; none while it loads, nothing for one who may not read it. */
export function useDetails(session: SessionId): ReadonlyMap<string, Detail> | undefined {
	const hold = useHeld(Details, { session }, DETAILS);
	const details = hold.kind === "ready" ? hold.held.data.details : undefined;
	return useMemo(
		() =>
			details === undefined
				? hold.kind === "loading"
					? undefined
					: NO_DETAILS
				: new Map(details.map((each) => [each.conversation, each])),
		[details, hold.kind],
	);
}

type Model = NonNullable<Agent["model"]>;
type ProviderParams = Parameters<typeof useHeldEach<typeof ProviderModels>>[1][number];
const MODELS = ["models"] as const;

/** Models' names as their providers give them; a model's id where the provider is not the reader's to see. */
export function useModelNames(agents: readonly Pick<Agent, "model">[]): (model: Model) => string {
	const wanted = [...new Set(agents.flatMap(({ model }) => (model === null ? [] : [model.provider])))]
		.sort()
		.join("\n");
	const providers = useMemo(
		// Pi stores the provider as text; it is a model provider's id.
		() => (wanted === "" ? [] : wanted.split("\n").map((provider) => ({ provider }) as ProviderParams)),
		[wanted],
	);
	const holds = useHeldEach(ProviderModels, providers, MODELS);
	return ({ provider, model }) => {
		const hold = holds[providers.findIndex((each) => each.provider === provider)];
		const rows = hold?.kind === "ready" ? hold.held.data.models.rows : [];
		return rows.find((each) => each.model === model)?.name ?? model;
	};
}
