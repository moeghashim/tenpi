// The subagents over the message box, in place of Pi's own: a chip that says what they do, and over it the list. As
// Pi's: nothing while no subagent is left unarchived or where nothing opens one.

import { Chip } from "@earendil-works/elanor-react";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./bar.module.css";
import { List } from "./list.tsx";
import { messages } from "./messages.ts";
import { useOpenConversation, WorkingMark } from "./pi.web.ts";
import { useAgent } from "./use-agent.ts";
import { type Agent, groupOf } from "./words.ts";

const READ = ["subagents"] as const;

export function AgentsBar({ session }: { readonly session: SessionId }) {
	const hold = useAgent(session, READ);
	const open = useOpenConversation();
	if (hold.kind !== "ready" || open === undefined) return null;
	const { rows } = hold.held.data.subagents;
	return rows.length === 0 ? null : <Bar agents={rows} open={open} session={session} />;
}

type BarProps = {
	readonly session: SessionId;
	readonly agents: readonly Agent[];
	readonly open: (conversation: ConversationKey) => void;
};

function Bar({ session, agents, open }: BarProps) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const { onOpenChange } = popup;
	const line = useRef<HTMLDivElement>(null);
	const list = useRef<HTMLDivElement>(null);
	// A transcript opened from the list takes the focus with it; anything else gives it back to the chip.
	const left = useRef(false);
	const finalFocus = useCallback(() => {
		const stays = !left.current;
		left.current = false;
		return stays;
	}, []);
	const onOpen = useCallback(
		(conversation: ConversationKey) => {
			left.current = true;
			onOpenChange(false);
			open(conversation);
		},
		[onOpenChange, open],
	);
	return (
		<div className={styles.bar} data-subagents-bar="" ref={line}>
			<Popover.Root popup={popup}>
				<Summary agents={agents} />
				<Popover.Portal>
					<Popover.Positioner
						align="start"
						anchor={line}
						className={styles.place}
						collisionAvoidance={{ side: "none" }}
						side="top"
					>
						<Popover.Popup
							className={styles.card}
							data-subagents-list=""
							finalFocus={finalFocus}
							initialFocus={list}
							ref={list}
						>
							<Popover.Title className={styles.title}>{t("title")}</Popover.Title>
							<List onOpen={onOpen} session={session} />
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		</div>
	);
}

/** A run steered on at once never makes the chip flicker. */
const SETTLE_MS = 1500;

/** How many run and failed; the last run's look a moment longer. */
function useCounts(agents: readonly Agent[]) {
	const groups = agents.map(groupOf);
	const running = groups.filter((group) => group === "running").length;
	const failed = groups.filter((group) => group === "failed").length;
	const [shown, setShown] = useState({ running, failed });
	useEffect(() => {
		const timer = setTimeout(() => setShown({ running, failed }), running > 0 ? 0 : SETTLE_MS);
		return () => clearTimeout(timer);
	}, [running, failed]);
	return running > 0 || shown.running === 0 ? { running, failed } : shown;
}

function Summary({ agents }: { readonly agents: readonly Agent[] }) {
	const { t } = useMessages(messages);
	const { running, failed } = useCounts(agents);
	const [first, second] = agents;
	const only = second === undefined ? first?.name : undefined;
	const title = only ?? t("title");
	const words = [
		running > 0
			? { key: "running", text: t("runningCount", running) }
			: only === undefined || failed > 0
				? { key: "all", text: t("allCount", agents.length) }
				: undefined,
		failed > 0 ? { key: "failed", text: t("failedCount", failed) } : undefined,
	].filter((word) => word !== undefined);
	return (
		<Popover.Trigger
			render={
				<Chip.Root
					className={styles.chip}
					data-subagents-summary=""
					data-subagents-summary-state={running > 0 ? "running" : "resting"}
					render={
						<button
							aria-label={
								words.length === 0
									? title
									: t(
											"summary",
											title,
											words.map(({ text }) => text),
										)
							}
							type="button"
						/>
					}
					variant="soft"
				/>
			}
		>
			<Chip.Icon>
				<WorkingMark working={running > 0} />
			</Chip.Icon>
			<Chip.Label>
				<span className={styles.name}>{title}</span>
				{words.map(({ key, text }) => (
					<span className={styles.count} data-subagents-count={key} key={key}>
						{text}
					</span>
				))}
			</Chip.Label>
		</Popover.Trigger>
	);
}
