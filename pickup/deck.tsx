// What waits, one card at a time. ↵ opens the card and the arrows go through them whenever nothing else on the page has
// the keyboard; the card's own buttons do the same.

import { Button, ButtonLink } from "@earendil-works/elanor-react";
import { type Context, MyMarks, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, PiMark, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import styles from "./deck.module.css";
import type { Places } from "./links.ts";
import { messages } from "./messages.ts";
import { PutAway } from "./own.ts";
import { type Item, type News, placeOf, type SessionRow } from "./queue.ts";
import { covered, plain } from "./use-arrows.ts";
import { ago, MINUTE, useNow } from "./use-now.ts";
import { useRun } from "./use-run.ts";
import { SessionLine, useWords } from "./words.ts";

const DO = { ask: "doAnswer", answer: "doRead", failed: "doLook" } as const;
const NO_READ = [] as const;
/** More cards than this and their marks say nothing a number doesn't. */
const MARKS = 16;
/** So close to the end of what is loaded, the next page comes. */
const AHEAD = 3;

type DeckProps = {
	readonly items: readonly Item[];
	readonly more: ((ctx: Context) => Promise<unknown>) | undefined;
	readonly places: Places;
	readonly nameOf: (workspace: WorkspaceId) => string | undefined;
	readonly projectOf: (row: SessionRow) => string;
	/** The project of a session by its id; none while it isn't among the loaded ones. */
	readonly projectIn: (session: WorkspaceId) => string | undefined;
};

export function Deck({ items, more, places, nameOf, projectOf, projectIn }: DeckProps) {
	const { t, locale } = useMessages(messages);
	const now = useNow(MINUTE);
	const [had, setHad] = useState<{ readonly key: string; readonly at: number }>();
	const card = useRef<HTMLElement>(null);
	const open = useRef<HTMLAnchorElement>(null);
	const at = placeOf(items, had);
	const item = items[at];
	const key = item?.key;
	// Stays with its card while others come and go before it, and at its place once the card itself is gone.
	if (key !== undefined && (had?.key !== key || had.at !== at)) setHad({ key, at });
	const go = (to: number) => {
		const next = (to + items.length) % items.length;
		const chosen = items[next];
		if (chosen !== undefined) setHad({ key: chosen.key, at: next });
	};

	const words = useWords();
	const loading = useAction();
	const loadMore = useEffectEvent(() => {
		if (more !== undefined && !loading.pending) void loading.run(more);
	});
	const near = more !== undefined && at >= items.length - AHEAD;
	// biome-ignore lint/correctness/useExhaustiveDependencies: each page that came asks again
	useEffect(() => {
		if (near) loadMore();
	}, [near, items.length]);

	const press = useEffectEvent((event: KeyboardEvent) => {
		if (!plain(event) || covered()) return;
		const { target } = event;
		if (!(target instanceof Node) || card.current === null) return;
		// The page itself has the keyboard: Pi gives it to the frame around the app, a browser to the body.
		const free = target !== card.current && target.contains(card.current);
		if (!free && card.current.closest("[data-pickup]")?.contains(target) !== true) return;
		if (event.key === "ArrowRight") go(at + 1);
		else if (event.key === "ArrowLeft") go(at - 1);
		else if (event.key === "Enter" && free && item !== undefined) places.openItem(item);
		else return;
		event.preventDefault();
	});
	useEffect(() => {
		const listen = (event: KeyboardEvent) => press(event);
		document.addEventListener("keydown", listen);
		return () => document.removeEventListener("keydown", listen);
	}, []);

	if (item === undefined) return null;
	const time = ago(item.at, now, locale);
	const name = (each: Item) => (each.kind === "ask" ? each.text : each.row.name);
	const single = items.length === 1;
	return (
		<section aria-label={t("waiting")} className={styles.deck} data-pickup-deck={items.length}>
			{single ? null : (
				<div className={styles.queue}>
					<span className={styles.count}>{t("position", at + 1, items.length, more !== undefined)}</span>
					{items.length > MARKS || more !== undefined ? null : (
						<div className={styles.marks}>
							{items.map((each, index) => (
								<button
									aria-current={each.key === key ? "true" : undefined}
									aria-label={t("goTo", t(each.kind), name(each))}
									className={styles.mark}
									data-kind={each.kind}
									key={each.key}
									onClick={() => go(index)}
									// The arrows and Next go the same way: these are no stops for Tab.
									tabIndex={-1}
									title={name(each)}
									type="button"
								/>
							))}
						</div>
					)}
				</div>
			)}
			<div className={styles.stack} data-under={Math.min(items.length - 1, 2)}>
				<article
					className={styles.card}
					data-pickup-card={item.kind}
					data-words={words ? "" : undefined}
					ref={card}
				>
					<div aria-live="polite" className={styles.body} key={key}>
						<div className={styles.kind}>
							<span aria-hidden="true" className={styles.dot} data-kind={item.kind} />
							{t(item.kind)}
							<time className={styles.time} dateTime={new Date(item.at).toISOString()}>
								{time === undefined ? t("justNow") : t("ago", time)}
							</time>
						</div>
						<h2 className={styles.title}>{name(item)}</h2>
						{item.kind === "ask" ? (
							<>
								{item.why === "" ? null : <p className={styles.why}>{item.why}</p>}
								<p className={styles.from}>
									{[nameOf(item.from) ?? item.asker, projectIn(item.from)].filter(Boolean).join(" · ")}
								</p>
							</>
						) : (
							<>
								{item.kind === "failed" ? <Reason row={item.row} /> : null}
								<p className={styles.from}>{projectOf(item.row)}</p>
								{words && item.kind === "answer" ? (
									<p className={styles.said}>
										<SessionLine row={item.row} />
									</p>
								) : null}
							</>
						)}
					</div>
					<div className={styles.actions}>
						<ButtonLink className={styles.open} hierarchy="primary" href={places.item(item)} ref={open}>
							{t(DO[item.kind])}
							<Key>↵</Key>
						</ButtonLink>
						{single ? null : (
							<Button className={styles.next} hierarchy="tertiary" onClick={() => go(at + 1)}>
								{t("next")}
								<Key>→</Key>
							</Button>
						)}
						{item.kind === "ask" ? null : <Dismiss item={item} left={() => open.current?.focus()} />}
					</div>
				</article>
			</div>
		</section>
	);
}

/** A key's sign on a button, for the eye alone. */
function Key({ children }: { readonly children: string }) {
	return (
		<span aria-hidden="true" className={styles.key}>
			{children}
		</span>
	);
}

/** Why the session's run failed, as its agent was told; its short code where that isn't the reader's to see. */
function Reason({ row }: { readonly row: SessionRow }) {
	const run = useRun(row.row, "failed");
	const code = row.summary?.reason;
	const why = run?.detail ?? (typeof code === "string" ? code : undefined);
	return why === undefined ? null : (
		<p className={styles.why} title={why}>
			{why}
		</p>
	);
}

/** Puts the session away as it is now; `left` takes the keyboard on when the button that had it goes. */
function Dismiss({ item, left }: { readonly item: News; readonly left: () => void }) {
	const { t } = useMessages(messages);
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(marks);
	if (marks === undefined) return null;
	const { row, touchedAt } = item.row;
	return (
		<>
			<Button
				className={styles.dismiss}
				hierarchy="tertiary"
				onClick={async (event) => {
					const had = event.currentTarget.contains(document.activeElement);
					const { kind } = await action.run((ctx) =>
						marks.plain.set({ workspace: row, row, mark: PutAway.name, value: touchedAt }, ctx),
					);
					if (had && kind === "done") left();
				}}
				pending={action.pending}
				title={t("dismissHint")}
			>
				{t("dismiss")}
			</Button>
			<ErrorLine text={action.error} />
		</>
	);
}

/** A card with nothing waiting on it: what is so, and what to do. Without words: still loading. */
export function Note({
	title,
	text,
	children,
}: {
	readonly title?: string;
	readonly text?: string;
	readonly children?: ReactNode;
}) {
	return (
		<section aria-busy={title === undefined} className={`${styles.card} ${styles.note}`} data-pickup-note="">
			{title === undefined ? null : (
				<>
					<PiMark size={44} />
					<h2 className={styles.title}>{title}</h2>
					<p className={styles.from}>{text}</p>
					{children}
				</>
			)}
		</section>
	);
}
