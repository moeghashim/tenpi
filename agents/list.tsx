// The list: the subagents by what became of them, the archived ones behind a fold. A row opens in place, one at a time.

import { Button, Collapsible } from "@earendil-works/elanor-react";
import { matchesWords, type SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import {
	ChevronRightIcon,
	ErrorLine,
	NotAvailable,
	SearchField,
	useAction,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import styles from "./list.module.css";
import { messages } from "./messages.ts";
import { Row } from "./row.tsx";
import { useAgent, useDetails } from "./use-agent.ts";
import { type Agent, GROUPS, type Group, groupOf } from "./words.ts";

/** From one more than this on, a name is quicker to type than to find. */
const FILTER_FROM = 8;

const READ = ["subagents", "conversations", "main"] as const;
const ARCHIVED = ["archivedSubagents"] as const;

type ListProps = { readonly session: SessionId; readonly onOpen: (conversation: ConversationKey) => void };

export function List({ session, onOpen }: ListProps) {
	const { t } = useMessages(messages);
	const hold = useAgent(session, READ);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const { run, pending, error } = useAction(held);
	const details = useDetails(session);
	const [query, setQuery] = useState("");
	const [shown, setShown] = useState<ConversationKey>();
	const agents = held?.data.subagents.rows ?? NONE;
	const element = useRef<HTMLDivElement>(null);
	// A row that goes takes the focus with it: it stays in the list, so Escape still closes it.
	// biome-ignore lint/correctness/useExhaustiveDependencies: at each change of the rows
	useLayoutEffect(() => {
		if (document.activeElement === document.body || document.activeElement === null) element.current?.focus();
	}, [agents]);
	if (hold.kind === "unavailable") return <NotAvailable />;
	if (hold.kind === "failed") return <ErrorLine text={hold.error} />;
	if (held === undefined) return null;

	const { conversations, main } = held.data;
	const mainModel = conversations.rows.find(({ conversation }) => conversation === main)?.model ?? undefined;
	const archiver = held.can.archive;
	const archive =
		archiver &&
		((which: readonly ConversationKey[], archived: boolean) =>
			void run(async (ctx) => {
				for (const conversation of which) await archiver.archiveAgent({ conversation, archived }, ctx);
			}));
	const groups = grouped(query === "" ? agents : agents.filter(({ name }) => matchesWords(name, query)));
	const used = GROUPS.filter((group) => groups[group].length > 0);
	const row = (agent: Agent, archived: boolean) => (
		<Row
			agent={agent}
			archive={archive && (() => archive([agent.conversation], !archived))}
			archived={archived}
			detail={details?.get(agent.conversation)}
			key={agent.conversation}
			loading={details === undefined}
			mainModel={mainModel}
			onOpen={() => onOpen(agent.conversation)}
			onShow={(show) => setShown(show ? agent.conversation : undefined)}
			pending={pending}
			shown={shown === agent.conversation}
		/>
	);
	return (
		<div className={styles.list} ref={element} tabIndex={-1}>
			{agents.length > FILTER_FROM || query !== "" ? (
				<SearchField
					data={{ "data-subagents-filter": "" }}
					onChange={setQuery}
					placeholder={t("filter")}
					value={query}
				/>
			) : null}
			<div className={styles.rows} data-subagents-rows="">
				{query !== "" && used.length === 0 ? <p className={styles.empty}>{t("noMatch")}</p> : null}
				{used.map((group) => (
					<GroupOf
						action={
							// Not while a name is typed: it would archive only those shown.
							group === "done" && archive !== undefined && groups.done.length > 1 && query === "" ? (
								<Button
									data-subagents-archive-done=""
									density="compact"
									hierarchy="tertiary"
									onClick={() =>
										archive(
											groups.done.map(({ conversation }) => conversation),
											true,
										)
									}
									pending={pending}
								>
									{t("archiveAll")}
								</Button>
							) : null
						}
						alone={used.length === 1}
						group={group}
						key={group}
					>
						{groups[group].map((agent) => row(agent, false))}
					</GroupOf>
				))}
				<Collapsible.Root className={styles.archived}>
					<Collapsible.Trigger className={styles.fold} data-subagents-archived-fold="">
						{t("archived")}
						<ChevronRightIcon className={styles.chevron} />
					</Collapsible.Trigger>
					<Collapsible.Panel>
						<Archived row={(agent) => row(agent, true)} session={session} />
					</Collapsible.Panel>
				</Collapsible.Root>
			</div>
			<ErrorLine text={error} />
		</div>
	);
}

const NONE: readonly Agent[] = [];

/** By group, the latest active first. */
function grouped(agents: readonly Agent[]): Readonly<Record<Group, readonly Agent[]>> {
	const sorted = agents.toSorted((a, b) => b.lastActivityAt - a.lastActivityAt);
	const of = (group: Group) => sorted.filter((agent) => groupOf(agent) === group);
	return { failed: of("failed"), running: of("running"), done: of("done") };
}

type GroupProps = {
	readonly group: Group;
	/** The only one: its name says nothing the chip doesn't, unless it has an action beside it. */
	readonly alone: boolean;
	readonly action: ReactNode;
	readonly children: ReactNode;
};

function GroupOf({ group, alone, action, children }: GroupProps) {
	const { t } = useMessages(messages);
	const title = useId();
	const bare = alone && action === null;
	return (
		// biome-ignore lint/a11y/useSemanticElements: rows of a list, not a form's fields
		<div
			aria-label={bare ? t(group) : undefined}
			aria-labelledby={bare ? undefined : title}
			className={styles.group}
			data-subagents-group={group}
			role="group"
		>
			{bare ? null : (
				<div className={styles.head}>
					<span id={title}>{t(group)}</span>
					{action}
				</div>
			)}
			<ul className={styles.items}>{children}</ul>
		</div>
	);
}

function Archived({ session, row }: { readonly session: SessionId; readonly row: (agent: Agent) => ReactNode }) {
	const { t } = useMessages(messages);
	const hold = useAgent(session, ARCHIVED);
	if (hold.kind === "loading") return null;
	if (hold.kind === "failed") return <ErrorLine text={hold.error} />;
	if (hold.kind === "unavailable") return <p className={styles.empty}>{hold.why ?? t("unavailable")}</p>;
	const { rows } = hold.held.data.archivedSubagents;
	if (rows.length === 0) return <p className={styles.empty}>{t("noArchived")}</p>;
	return (
		<ul className={styles.items} data-subagents-archived="">
			{rows.map(row)}
		</ul>
	);
}
