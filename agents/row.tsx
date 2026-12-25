// One subagent: its robot on a tile in its state's color, its name and time, and a line on what it does or what came of
// it. A press opens its details under it.

import { Collapsible, IconButton, Tooltip } from "@earendil-works/elanor-react";
import { ArchiveIcon, CallSplitIcon, UnarchiveIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useRef } from "react";
import { Ago, Elapsed } from "./clock.tsx";
import { AgentDetails } from "./details.tsx";
import { messages } from "./messages.ts";
import type { Detail } from "./own.ts";
import { WorkingMark } from "./pi.web.ts";
import styles from "./row.module.css";
import { useModelNames } from "./use-agent.ts";
import { type Agent, doing, firstSentence, groupOf, whyFailed } from "./words.ts";

export type RowProps = {
	readonly agent: Agent;
	readonly archived: boolean;
	/** What is kept of it; none yet while `loading`, none at all where it is not known. */
	readonly detail: Detail | undefined;
	readonly loading: boolean;
	readonly mainModel: NonNullable<Agent["model"]> | undefined;
	readonly shown: boolean;
	readonly onShow: (show: boolean) => void;
	readonly onOpen: () => void;
	/** Archives it, or restores an archived one; none for who may not. */
	readonly archive: (() => void) | undefined;
	readonly pending: boolean;
};

export function Row(props: RowProps) {
	const { agent, archived, archive, pending, shown, onShow, mainModel } = props;
	const { t } = useMessages(messages);
	const { name, model, run } = agent;
	const nameOf = useModelNames([agent]);
	const group = groupOf(agent);
	const differs = model !== null && (model.provider !== mainModel?.provider || model.model !== mainModel.model);
	const element = useRef<HTMLLIElement>(null);
	useEffect(() => {
		if (shown) element.current?.scrollIntoView({ block: "nearest" });
	}, [shown]);
	const [Icon, label] = archived ? [UnarchiveIcon, t("restoreOne", name)] : [ArchiveIcon, t("archiveOne", name)];
	return (
		<Collapsible.Root
			className={styles.row}
			data-agents-row={name}
			data-agents-state={archived ? "archived" : run.kind === "stopped" ? "stopped" : group}
			onOpenChange={onShow}
			open={shown}
			render={<li ref={element} />}
		>
			<div className={styles.top}>
				<Collapsible.Trigger className={styles.press}>
					<span aria-hidden className={styles.tile} />
					<span className={styles.name}>
						<span className={styles.cut} dir="auto" title={name}>
							{name}
						</span>
						{agent.forked ? (
							<CallSplitIcon aria-label={t("forked")} className={styles.forked}>
								<title>{t("forked")}</title>
							</CallSplitIcon>
						) : null}
						{differs ? <span className={styles.model}>{nameOf(model)}</span> : null}
					</span>
					<span className={styles.time}>
						{group === "running" && !archived ? (
							<>
								<WorkingMark working />
								{run.kind === "busy" && run.work !== undefined ? <Elapsed from={run.work.startedAt} /> : null}
							</>
						) : (
							<Ago at={agent.lastActivityAt} />
						)}
					</span>
					<Line {...props} />
				</Collapsible.Trigger>
				{archive === undefined || shown ? null : (
					<span className={styles.quick}>
						<Tooltip.Root>
							<Tooltip.Trigger
								render={
									<IconButton
										aria-label={label}
										data-subagents-archive={archived ? undefined : name}
										data-subagents-restore={archived ? name : undefined}
										disabled={pending}
										focusableWhenDisabled
										hierarchy="tertiary"
										onClick={archive}
									/>
								}
							>
								<Icon />
							</Tooltip.Trigger>
							<Tooltip.Portal>
								<Tooltip.Positioner>
									<Tooltip.Popup>{label}</Tooltip.Popup>
								</Tooltip.Positioner>
							</Tooltip.Portal>
						</Tooltip.Root>
					</span>
				)}
			</div>
			<Collapsible.Panel
				className={styles.panel}
				onTransitionEnd={({ target, currentTarget }) => {
					if (shown && target === currentTarget) element.current?.scrollIntoView({ block: "nearest" });
				}}
			>
				<AgentDetails {...props} modelName={model === null ? undefined : nameOf(model)} />
			</Collapsible.Panel>
		</Collapsible.Root>
	);
}

/** What it does now, what came of it, or why it failed. */
function Line({ agent, detail, loading, archived }: RowProps) {
	const { t } = useMessages(messages);
	const { run } = agent;
	const group = groupOf(agent);
	if (run.kind === "failed")
		return (
			<span className={styles.line} data-agents-line="failed">
				{t.render(whyFailed(run.reason, run.detail))}
			</span>
		);
	if (group === "running" && !archived) {
		const work = run.kind === "busy" ? run.work : undefined;
		return (
			<span className={styles.line} data-agents-line="running">
				{t.render(doing(work?.step))}
				{work === undefined || work.rounds === 0 ? null : ` · ${t("rounds", work.rounds)}`}
			</span>
		);
	}
	const said = detail?.result ? firstSentence(detail.result.text) : undefined;
	return (
		<span className={styles.line} data-agents-line="done" dir="auto">
			{run.kind === "stopped" ? t("stopped") : (said ?? (loading ? "\u00a0" : t("finished")))}
		</span>
	);
}
