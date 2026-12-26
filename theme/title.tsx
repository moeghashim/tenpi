// A session's name in the window's title bar, shown while the sidebar is put away: a press on it renames the session in
// place. Pi's own title stands for anything else, and in Pi's own look.

import { NAME_MAX, type SessionId, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useAction, useMessages, useWorkspace } from "@earendil-works/pi-roam/v1/web";
import type { CodingScreenTitleProps } from "@earendil-works/pi-roam/v1/web/coding";
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { messages } from "./messages.ts";
import { TitleBarTitle } from "./pi.web.ts";
import { useTenpi } from "./theme-now.ts";
import styles from "./title.module.css";

export function ScreenTitle({ shows, BuiltIn }: CodingScreenTitleProps) {
	const tenpi = useTenpi();
	if (!tenpi || shows.kind !== "session") return <BuiltIn shows={shows} />;
	return <TitleBarTitle title={<SessionName key={shows.session} session={shows.session} />} />;
}

const INFO = ["info"] as const;

function SessionName({ session }: { readonly session: SessionId }) {
	const { t } = useMessages(messages);
	const hold = useWorkspace(session as WorkspaceId, INFO);
	const [editing, setEditing] = useState(false);
	const button = useRef<HTMLButtonElement>(null);
	const back = useRef(false);
	useLayoutEffect(() => {
		if (editing || !back.current) return;
		back.current = false;
		button.current?.focus();
	}, [editing]);
	if (hold.kind !== "ready") return null;
	const { name } = hold.held.data.info;
	const rename = hold.held.can.rename;
	if (rename === undefined) return <span className={styles.name}>{name}</span>;
	if (!editing)
		return (
			<button
				aria-label={t("renameThis", name)}
				className={`${styles.name} ${styles.press}`}
				data-tenpi-title=""
				onClick={() => setEditing(true)}
				ref={button}
				title={t("rename")}
				type="button"
			>
				{name}
			</button>
		);
	return (
		<NameField
			name={name}
			onEnd={(focus) => {
				back.current = focus;
				setEditing(false);
			}}
			save={async (next, ctx) => {
				await rename.setName({ name: next }, ctx);
			}}
		/>
	);
}

type Save = (name: string, ctx: Parameters<Parameters<ReturnType<typeof useAction>["run"]>[0]>[0]) => Promise<void>;

function NameField({
	name,
	save,
	onEnd,
}: {
	readonly name: string;
	readonly save: Save;
	readonly onEnd: (focus: boolean) => void;
}) {
	const { t } = useMessages(messages);
	const action = useAction();
	const [draft, setDraft] = useState(name);
	const [refused, setRefused] = useState<string>();
	const field = useRef<HTMLInputElement>(null);
	// Enter and the blur after it come in one turn: the first ends the edit, only a refusal opens it again.
	const ending = useRef(false);
	useLayoutEffect(() => field.current?.select(), []);
	const end = async (by: "enter" | "blur") => {
		if (ending.current || (by === "blur" && refused !== undefined)) return;
		ending.current = true;
		const next = draft.trim();
		if (next !== "" && next !== name.trim()) {
			const result = await action.run((ctx) => save(next, ctx));
			if (result.kind === "failed") {
				ending.current = false;
				setRefused(result.error);
				return;
			}
		}
		onEnd(by === "enter");
	};
	const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		// WebKit ends a composition before its confirming key (229).
		if (event.nativeEvent.isComposing || event.keyCode === 229) return;
		if (event.key !== "Enter" && event.key !== "Escape") return;
		event.preventDefault();
		event.stopPropagation();
		if (event.key === "Enter") void end("enter");
		else if (!ending.current) {
			ending.current = true;
			onEnd(true);
		}
	};
	return (
		<span className={styles.edit}>
			{/* As wide as its words. */}
			<span aria-hidden="true" className={styles.measure}>
				{draft === "" ? " " : draft}
			</span>
			<input
				aria-invalid={refused !== undefined}
				aria-label={t("rename")}
				autoComplete="off"
				// biome-ignore lint/a11y/noAutofocus: opened by a press on the name it stands for.
				autoFocus
				className={styles.field}
				data-tenpi-title-field=""
				maxLength={NAME_MAX}
				onBlur={() => void end("blur")}
				onChange={(event) => {
					setDraft(event.target.value);
					setRefused(undefined);
				}}
				onKeyDown={onKeyDown}
				readOnly={action.pending}
				ref={field}
				title={refused}
				value={draft}
			/>
		</span>
	);
}
