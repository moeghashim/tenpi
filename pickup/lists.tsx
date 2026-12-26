// The sessions that don't wait: those at work, with what their agents are at, and the others, the latest first.

import { Button } from "@earendil-works/elanor-react";
import type { Context } from "@earendil-works/pi-roam/v1";
import { ErrorLine, type PagedHold, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type CSSProperties, type ReactNode, useEffect, useEffectEvent, useId, useState } from "react";
import type { Places } from "./links.ts";
import styles from "./lists.module.css";
import { messages } from "./messages.ts";
import type { SessionRow } from "./queue.ts";
import { ago, MINUTE, SECOND, useNow } from "./use-now.ts";
import { useRun } from "./use-run.ts";
import { SessionLine, SessionTile, useWords } from "./words.ts";

type ListProps = {
	/** The rows to show, of `list`'s. */
	readonly rows: readonly SessionRow[];
	readonly list: PagedHold<SessionRow>;
	readonly places: Places;
	readonly projectOf: (row: SessionRow) => string;
};

/** How many rows a list starts with, and how many each More adds. */
const AT_WORK = 5;
const AT_REST = 6;
const STEP = 10;
/** Pages read on their own when most of a page shows elsewhere on the screen. */
const PAGES = 5;

export function Working({ rows, list, places, projectOf }: ListProps) {
	const { t } = useMessages(messages);
	const { shown, more } = usePart(rows, list, AT_WORK);
	if (rows.length === 0) return null;
	return (
		<Part more={more} title={t("working")}>
			{shown.map((row) => (
				<AtWork href={places.session(row.row)} key={row.row} project={projectOf(row)} row={row} />
			))}
		</Part>
	);
}

/** A session at work. Whoever may not see its agents sees that it works. */
function AtWork({ row, href, project }: { readonly row: SessionRow; readonly href: string; readonly project: string }) {
	const { t, locale } = useMessages(messages);
	const now = useNow(SECOND);
	const words = useWords();
	const work = useRun(row.row, "busy")?.work;
	const seconds = work === undefined ? undefined : Math.max(0, Math.floor((now - work.startedAt) / SECOND));
	const step = work?.step;
	const doing =
		step === undefined || step.kind === "working"
			? t("busy")
			: step.kind === "tools"
				? t("tools", new Intl.ListFormat(locale, { style: "narrow" }).format(new Set(step.names)))
				: t(step.kind);
	return (
		<li>
			<a className={styles.row} data-pickup-working={row.row} href={href}>
				{words ? (
					<SessionTile id={row.row} working>
						<Busy />
					</SessionTile>
				) : (
					<Busy />
				)}
				<span className={styles.two}>
					<span className={styles.name}>{row.name}</span>
					<span className={styles.about}>
						{project} · {doing}
					</span>
				</span>
				{seconds === undefined ? null : (
					<span className={styles.end}>
						{t("elapsed", Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60)}
					</span>
				)}
			</a>
		</li>
	);
}

/** The cells of a 3 by 3 grid around its middle, in the order the light goes. */
const AROUND = [0, 1, 2, 7, null, 3, 6, 5, 4];

function Busy() {
	return (
		<span aria-hidden="true" className={styles.busy}>
			{AROUND.map((turn, cell) =>
				turn === null ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: the grid never changes
					<b key={cell} />
				) : (
					// biome-ignore lint/suspicious/noArrayIndexKey: the grid never changes
					<i key={cell} style={{ "--turn": turn } as CSSProperties} />
				),
			)}
		</span>
	);
}

export function Earlier({ rows, list, places, projectOf }: ListProps) {
	const { t, locale } = useMessages(messages);
	const now = useNow(MINUTE);
	const words = useWords();
	const { shown, more } = usePart(rows, list, AT_REST);
	if (rows.length === 0) return null;
	return (
		<Part all={places.coding} more={more} title={t("earlier")}>
			{shown.map((row) => (
				<li key={row.row}>
					<a
						className={styles.row}
						data-pickup-earlier={row.row}
						data-words={words ? "" : undefined}
						href={places.session(row.row)}
					>
						<SessionTile className={styles.tile} id={row.row} />
						<span className={styles.name}>{row.name}</span>
						{words && row.attention !== "failed" ? (
							<span className={styles.words}>
								<SessionLine row={row} />
							</span>
						) : null}
						<span className={styles.project}>{projectOf(row)}</span>
						{row.attention === "failed" ? <span className={styles.failed}>{t("failed")}</span> : null}
						<span className={styles.end}>{ago(row.touchedAt, now, locale) ?? t("justNow")}</span>
					</a>
				</li>
			))}
		</Part>
	);
}

type More = { readonly run: () => void; readonly pending: boolean; readonly error: string | undefined };

/** The first of `rows`, and how to show more: those loaded already, then the list's next page. */
function usePart(rows: readonly SessionRow[], list: PagedHold<SessionRow>, first: number) {
	const [count, setCount] = useState(first);
	const [pages, setPages] = useState(0);
	const action = useAction();
	const next: ((ctx: Context) => Promise<null>) | undefined =
		list.kind === "ready" && list.moreAfter ? list.more : undefined;
	const load = useEffectEvent(() => {
		if (next === undefined || action.pending) return;
		setPages((read) => read + 1);
		void action.run(next);
	});
	// A page whose rows mostly show elsewhere on the screen leaves this part short.
	const short = rows.length < count && next !== undefined && pages < PAGES && !action.pending;
	useEffect(() => {
		if (short) load();
	}, [short]);
	const more: More | undefined =
		rows.length > count || next !== undefined
			? {
					run: () => {
						setCount(count + STEP);
						setPages(0);
					},
					pending: action.pending,
					error: action.error,
				}
			: undefined;
	return { shown: rows.slice(0, count), more };
}

/** A titled list, with More below it and, given `all`, a link to where all of it is. */
function Part({
	title,
	more,
	all,
	children,
}: {
	readonly title: string;
	readonly more: More | undefined;
	readonly all?: string;
	readonly children: ReactNode;
}) {
	const { t } = useMessages(messages);
	const label = useId();
	return (
		<section aria-labelledby={label} className={styles.part}>
			<div className={styles.label}>
				<h2 id={label}>{title}</h2>
				{all === undefined ? null : (
					<a className={styles.all} href={all}>
						{t("all")}
					</a>
				)}
			</div>
			<ul className={styles.list}>{children}</ul>
			{more === undefined ? null : (
				<Button className={styles.more} hierarchy="tertiary" onClick={more.run} pending={more.pending}>
					{t("more")}
				</Button>
			)}
			<ErrorLine text={more?.error} />
		</section>
	);
}
