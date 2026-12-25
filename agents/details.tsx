// What an opened row shows: what the subagent was asked, what it does or what came of it, a few facts, and what to do
// with it. What isn't known is left out.

import { imageLinks, Markdown, type MarkdownHeadingProps } from "@earendil-works/elanor-markdown/react";
import { Button } from "@earendil-works/elanor-react";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { Elapsed } from "./clock.tsx";
import styles from "./details.module.css";
import { messages } from "./messages.ts";
import type { Excerpt } from "./own.ts";
import type { RowProps } from "./row.tsx";
import { doing, groupOf, whyFailed } from "./words.ts";

type DetailsProps = RowProps & { readonly modelName: string | undefined };

export function AgentDetails({ agent, archived, detail, modelName, onOpen, archive, pending }: DetailsProps) {
	const { t } = useMessages(messages);
	const { run, model, location } = agent;
	const running = groupOf(agent) === "running" && !archived;
	const work = run.kind === "busy" ? run.work : undefined;
	const thinking = model === null || model.thinking === "off" ? undefined : model.thinking;
	return (
		<div className={styles.details} data-agents-details="">
			{detail?.task ? (
				<Part title={t("asked")}>
					<Words of={detail.task} />
				</Part>
			) : null}
			{detail?.message ? (
				<Part title={t("since")}>
					<Words of={detail.message} />
				</Part>
			) : null}
			{running ? (
				<Part title={t("doing")}>
					<p>
						{t.render(doing(work?.step))}
						{work === undefined || work.rounds === 0 ? null : ` · ${t("rounds", work.rounds)}`}
					</p>
				</Part>
			) : run.kind === "failed" ? (
				<Part title={t("why")}>
					{run.detail === undefined ? (
						<p>{t.render(whyFailed(run.reason, undefined))}</p>
					) : (
						<Words of={{ text: run.detail, cut: false }} />
					)}
				</Part>
			) : run.kind !== "stopped" && detail?.result ? (
				<Part title={t("result")}>
					<Words markdown of={detail.result} />
				</Part>
			) : null}
			<dl className={styles.facts}>
				{modelName === undefined ? null : (
					<Fact name={t("model")}>
						{thinking === undefined ? modelName : t("withThinking", modelName, thinking)}
					</Fact>
				)}
				{running && work !== undefined ? (
					<Fact name={t("runningFor")}>
						<Elapsed from={work.startedAt} />
					</Fact>
				) : null}
				{!running && detail?.took != null ? (
					<Fact name={t("took")}>{t("duration", Math.max(1, Math.round(detail.took / 1000)))}</Fact>
				) : null}
				{location === null || isScratch(location.folder) ? null : (
					<Fact name={t("folder")}>
						<span title={location.folder}>{endOf(location.folder)}</span>
					</Fact>
				)}
			</dl>
			<div className={styles.actions}>
				<Button data-agents-open="" density="compact" hierarchy="secondary" onClick={onOpen}>
					{t("open")}
				</Button>
				{archive === undefined ? null : (
					<Button
						data-agents-archive=""
						density="compact"
						hierarchy="tertiary"
						onClick={archive}
						pending={pending}
					>
						{t(archived ? "restore" : "archive")}
					</Button>
				)}
			</div>
		</div>
	);
}

/** Whether Pi made `folder` for a session without one of its own: its name is only an id. */
const isScratch = (folder: string) => /[\\/][Pp]i[\\/]scratch[\\/][0-9a-f-]{36}$/.test(folder);

/** A folder and the one it is in: a whole path is mostly what the folders share. */
const endOf = (path: string) =>
	path
		.split(/(?<=[^\\/][\\/])/)
		.slice(-2)
		.join("");

function Part({ title, children }: { readonly title: string; readonly children: ReactNode }) {
	const id = useId();
	return (
		<section aria-labelledby={id} className={styles.part}>
			<h3 id={id}>{title}</h3>
			{children}
		</section>
	);
}

function Fact({ name, children }: { readonly name: string; readonly children: ReactNode }) {
	return (
		<div>
			<dt>{name}</dt>
			<dd>{children}</dd>
		</div>
	);
}

type WordsProps = { readonly of: Excerpt; readonly markdown?: boolean };

/** A few lines of a text, and the rest of what is kept of it on a press. */
function Words({ of, markdown = false }: WordsProps) {
	const { t } = useMessages(messages);
	const id = useId();
	const [whole, setWhole] = useState(false);
	const [over, setOver] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = box.current;
		if (element === null || whole) return;
		const measure = () => setOver(element.scrollHeight > element.clientHeight + 1);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		if (element.firstElementChild !== null) observer.observe(element.firstElementChild);
		return () => observer.disconnect();
	}, [whole]);
	return (
		<div className={styles.words}>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: it only follows the focus of what is in it */}
			<div
				className={styles.box}
				data-over={over && !whole ? "" : undefined}
				data-whole={whole ? "" : undefined}
				id={id}
				// A link in the part not shown: it shows once the keyboard gets there.
				onFocus={() => over && setWhole(true)}
				ref={box}
			>
				{markdown ? (
					<div className={styles.markdown}>
						<Markdown breaks components={COMPONENTS} text={of.cut ? `${of.text}…` : of.text} />
					</div>
				) : (
					<p dir="auto">{of.cut ? `${of.text}…` : of.text}</p>
				)}
			</div>
			{over || whole ? (
				<button
					aria-controls={id}
					aria-expanded={whole}
					className={styles.more}
					onClick={() => setWhole(!whole)}
					type="button"
				>
					{t(whole ? "less" : "more")}
				</button>
			) : null}
			{of.cut && (whole || !over) ? <p className={styles.quiet}>{t("rest")}</p> : null}
		</div>
	);
}

/** A heading in so small a place is a line in bold. */
function SmallHeading({ children }: MarkdownHeadingProps) {
	return (
		<p dir="auto">
			<strong>{children}</strong>
		</p>
	);
}

const COMPONENTS = { ...imageLinks, heading: SmallHeading };
