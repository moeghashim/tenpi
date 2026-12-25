// The app: the greeting, what waits as one card, the agents at work, earlier sessions, and Pi's own things at the side.

import { ButtonLink } from "@earendil-works/elanor-react";
import { mayMake, PI_WORKSPACE, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	AddIcon,
	ErrorLine,
	type PagedHold,
	useHeld,
	useMe,
	useMessages,
	useSelection,
	useTargetNames,
	useWatch,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useMemo, useRef } from "react";
import styles from "./app.module.css";
import { Deck, Note } from "./deck.tsx";
import { HOME, usePlaces } from "./links.ts";
import { Earlier, Working } from "./lists.tsx";
import { messages } from "./messages.ts";
import {
	AnsweredAgain,
	AnsweredSessions,
	FailedAgain,
	FailedSessions,
	FirstAnswers,
	FirstAnswersAgain,
	RestingSessions,
	WorkingSessions,
} from "./own.ts";
import { SessionModels, SessionWorkspace } from "./pi.ts";
import { queueOf, type SessionRow, sessionIn } from "./queue.ts";
import { Side } from "./side.tsx";
import { useArrows } from "./use-arrows.ts";
import { useAsks } from "./use-asks.ts";
import { MINUTE, useNow } from "./use-now.ts";

const INFO = ["info"] as const;
const MODELS = ["complete", "listed"] as const;
const NONE: readonly SessionRow[] = [];

const rowsOf = (list: PagedHold<SessionRow>) => (list.kind === "ready" ? list.rows : NONE);

/** The screen for someone present in the whole Pi; a guest of some of its places is sent to the app showing those. */
export function PickUp() {
	const { t } = useMessages(messages);
	const hold = useWorkspace(PI_WORKSPACE, INFO);
	if (hold.kind === "loading") return null;
	if (hold.kind === "failed") return <ErrorLine text={hold.error} />;
	const info = hold.kind === "ready" ? hold.held.data.info : undefined;
	if (hold.kind === "ready" && info?.present === true) return <Screen pi={info.workspace} />;
	return (
		<div className={styles.app} data-pickup="guest">
			<div className={styles.guest}>
				<Greeting />
				<p className={styles.quiet}>{t("guest")}</p>
				<ButtonLink hierarchy="secondary" href={HOME}>
					{t("openHome")}
				</ButtonLink>
			</div>
		</div>
	);
}

function Greeting() {
	const { t } = useMessages(messages);
	const me = useMe();
	const hour = new Date(useNow(MINUTE)).getHours();
	const words =
		hour >= 5 && hour < 12
			? "morning"
			: hour >= 12 && hour < 17
				? "afternoon"
				: hour >= 17 && hour < 23
					? "evening"
					: "night";
	return <h1 className={styles.greeting}>{me?.kind === "person" ? t(words, me.name) : null}</h1>;
}

function Screen({ pi }: { readonly pi: WorkspaceId }) {
	const { t } = useMessages(messages);
	const places = usePlaces(pi);
	const screen = useRef<HTMLDivElement>(null);
	useArrows(screen);
	const under = { workspace: pi };
	const unread = useSelection(AnsweredSessions, under);
	const unreadAgain = useSelection(AnsweredAgain, under);
	const first = useSelection(FirstAnswers, under);
	const firstAgain = useSelection(FirstAnswersAgain, under);
	const failed = useSelection(FailedSessions, under);
	const failedAgain = useSelection(FailedAgain, under);
	const working = useSelection(WorkingSessions, under);
	const resting = useSelection(RestingSessions, under);
	const { asks, error } = useAsks();
	const models = useHeld(SessionModels, { workspace: pi, agents: "new" }, MODELS);
	const listed = models.kind === "ready" ? models.held.data : undefined;
	const providers = listed?.listed.rows;
	const noModel = listed?.complete === true && providers?.length === 0;

	const news = [unread, unreadAgain, first, firstAgain, failed, failedAgain];
	const items = useMemo(
		() =>
			queueOf(
				asks ?? [],
				[unread, unreadAgain, first, firstAgain].flatMap(rowsOf),
				[failed, failedAgain].flatMap(rowsOf),
			),
		[asks, unread, unreadAgain, first, firstAgain, failed, failedAgain],
	);
	const left = news.flatMap((list) => (list.kind === "ready" && list.moreAfter ? [list.more] : []));
	const waiting = useMemo(() => new Set(items.map(sessionIn)), [items]);
	// One that waits for an answer isn't at work, whatever its run says.
	const busy = rowsOf(working).filter(({ row }) => !waiting.has(row));
	const rest = rowsOf(resting).filter(({ row }) => !waiting.has(row));
	const lists = [...news, working, resting];
	const loading = asks === undefined || lists.some(({ kind }) => kind === "loading");
	const failure = lists.find((list) => list.kind === "failed");

	const shown = lists.flatMap(rowsOf);
	const names = useTargetNames({
		workspaces: [...shown.map(({ parent }) => parent), ...items.map(sessionIn)].filter((each) => each !== pi),
	}).workspaces;
	const nameOf = (workspace: WorkspaceId) => names.get(workspace)?.name;
	const projectOf = (row: SessionRow) => (row.parent === pi ? t("noProject") : (nameOf(row.parent) ?? ""));

	const projectIn = (session: WorkspaceId) => {
		const row = shown.find((each) => each.row === session);
		return row === undefined ? undefined : projectOf(row);
	};

	const empty = !loading && shown.length === 0 && items.length === 0;
	const more = left.length > 0;
	const moreWork = working.kind === "ready" && working.moreAfter;
	return (
		<div className={styles.app} data-pickup="" ref={screen}>
			<div className={styles.page}>
				<header className={styles.head}>
					<div className={styles.headText}>
						<Greeting />
						<p className={styles.quiet}>
							{loading || empty ? null : t("waits", items.length, more)}{" "}
							{loading || busy.length === 0 ? null : t("agents", busy.length, moreWork)}
						</p>
					</div>
					{noModel || empty ? null : (
						<NewSession href={places.newSession} main={!loading && items.length === 0} pi={pi} />
					)}
				</header>
				<div className={styles.main}>
					<ErrorLine text={failure?.kind === "failed" ? failure.error : error} />
					{noModel ? (
						<Note text={t("noModelText")} title={t("noModel")}>
							<ButtonLink className={styles.primary} hierarchy="primary" href={HOME}>
								{t("openHome")}
							</ButtonLink>
						</Note>
					) : null}
					{loading && !noModel ? (
						<Note />
					) : items.length > 0 ? (
						<Deck
							items={items}
							more={more ? (ctx) => Promise.all(left.map((next) => next(ctx))) : undefined}
							nameOf={nameOf}
							places={places}
							projectIn={projectIn}
							projectOf={projectOf}
						/>
					) : noModel || failure !== undefined ? null : empty ? (
						<Note text={t("emptyText")} title={t("empty")}>
							<NewSession href={places.newSession} main pi={pi} />
						</Note>
					) : (
						<Note text={t("caughtUpText")} title={t("caughtUp")} />
					)}
					<Working list={working} places={places} projectOf={projectOf} rows={busy} />
					<Earlier list={resting} places={places} projectOf={projectOf} rows={rest} />
				</div>
				<Side pi={pi} places={places} providers={providers} />
			</div>
		</div>
	);
}

const NO_READ = [] as const;

/** The start screen of a new session, for whoever may make one here. */
function NewSession({ pi, href, main }: { readonly pi: WorkspaceId; readonly href: string; readonly main: boolean }) {
	const { t } = useMessages(messages);
	const hold = useWorkspace(pi, NO_READ);
	const makes = useWatch(hold.kind === "ready" ? hold.held.can.present?.makes : undefined);
	if (makes === undefined || !mayMake(makes, SessionWorkspace)) return null;
	return (
		<ButtonLink
			className={main ? styles.primary : styles.secondary}
			data-pickup-new=""
			hierarchy={main ? "primary" : "tertiary"}
			href={href}
			iconStart={<AddIcon />}
		>
			{t("newSession")}
		</ButtonLink>
	);
}
