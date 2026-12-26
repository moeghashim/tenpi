// The pictures in a message someone sent, shown under its words in place of their files' chips. A press opens Pi's own
// viewer, through the chip, which stays in the page unseen (a copy of the message still names the file). Which file a
// chip names is no part of the page: it says so on the drag it starts, so it is asked with one that goes no further
// than the chip. The bytes come as Pi's viewer gets them, judged by the server for this person.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { withAbortSignal } from "@earendil-works/pi-roam/v1";
import type { MachineId } from "@earendil-works/pi-roam/v1/environments";
import { createPortal, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useState } from "react";
import { messages } from "./messages.ts";
import { Files } from "./pi-files.ts";
import { tenpiPlugin } from "./plugin.ts";
import styles from "./sent-pictures.module.css";

const MESSAGE = "[data-transcript-user]";
const CHIP = `${MESSAGE} [data-mention-look][data-mention-open="pi.files.file"]`;

type Sent = {
	readonly id: number;
	readonly chip: HTMLElement;
	readonly place: HTMLElement;
	readonly workspace: WorkspaceId;
	readonly machine: MachineId;
	readonly path: string;
};

export function SentPictures() {
	const [sent, setSent] = useState<readonly Sent[]>([]);
	useLayoutEffect(() => {
		const found = new Map<HTMLElement, Sent>();
		let ids = 0;
		const look = () => {
			let changed = false;
			for (const [chip, { place }] of found) {
				if (chip.isConnected && place.isConnected) continue;
				found.delete(chip);
				leave(chip, place);
				changed = true;
			}
			for (const chip of document.querySelectorAll<HTMLElement>(CHIP)) {
				if (found.has(chip)) continue;
				const subject = named(chip);
				const place = subject && placeFor(chip, subject.path);
				if (subject === undefined || place === undefined) continue;
				found.set(chip, { id: ids++, chip, place, ...subject });
				changed = true;
			}
			if (changed) setSent([...found.values()]);
		};
		look();
		const observer = new MutationObserver((changes) => {
			if (changes.some(touches)) look();
		});
		observer.observe(document.body, { childList: true, subtree: true });
		return () => {
			observer.disconnect();
			for (const [chip, { place }] of found) leave(chip, place);
			found.clear();
		};
	}, []);
	return sent.map((each) => createPortal(<Picture sent={each} />, each.place, String(each.id)));
}

const touches = ({ addedNodes, removedNodes }: MutationRecord) =>
	[...addedNodes, ...removedNodes].some(
		(node) =>
			node instanceof Element &&
			(node.matches(MESSAGE) ||
				node.querySelector(MESSAGE) !== null ||
				node.closest(MESSAGE) !== null ||
				node.matches("[data-mention-look]")),
	);

/** What `chip` names, as it puts it on a drag. */
function named(chip: HTMLElement): Pick<Sent, "workspace" | "machine" | "path"> | undefined {
	try {
		const data = new DataTransfer();
		const event = new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: data });
		// The page's root hands it to the chip; what listens past it (a desktop app's own drag) must not hear it.
		const stop = (heard: Event) => {
			if (heard === event) heard.stopPropagation();
		};
		document.documentElement.addEventListener("dragstart", stop);
		chip.dispatchEvent(event);
		document.documentElement.removeEventListener("dragstart", stop);
		for (const type of data.types) {
			if (!type.includes("mention")) continue;
			const said = data.getData(type);
			if (!said.startsWith("{")) continue;
			const { from, mentions } = JSON.parse(said) as {
				readonly from?: unknown;
				readonly mentions?: readonly {
					readonly subject?: { readonly machine?: unknown; readonly path?: unknown };
				}[];
			};
			const { machine, path } = mentions?.[0]?.subject ?? {};
			if (typeof from === "string" && typeof machine === "string" && typeof path === "string")
				return { workspace: from as WorkspaceId, machine: machine as MachineId, path };
		}
	} catch {
		// A page that lets no script start a drag: the chip stays as it is.
	}
	return undefined;
}

/** A place for `chip`'s picture in its message's row of them, under the words. */
function placeFor(chip: HTMLElement, path: string): HTMLElement | undefined {
	const bubble = chip.closest(MESSAGE)?.firstElementChild;
	const time = bubble?.querySelector("time");
	if (!bubble) return undefined;
	let row = bubble.querySelector<HTMLElement>("[data-tenpi-pictures]");
	if (row === null) {
		row = document.createElement("div");
		row.dataset.tenpiPictures = "";
		row.className = styles.row ?? "";
		let after: Element | null = time ?? null;
		while (after !== null && after.parentElement !== bubble) after = after.parentElement;
		bubble.insertBefore(row, after);
	}
	const place = document.createElement("div");
	place.className = styles.place ?? "";
	// All the room it will take, before the page is drawn: nothing the reader sees moves as the picture comes.
	const shape = shapes()[path];
	if (typeof shape === "number") place.style.setProperty("--shape", String(shape));
	chip.dataset.tenpiPictured = "";
	row.append(place);
	return place;
}

function leave(chip: HTMLElement, place: HTMLElement): void {
	delete chip.dataset.tenpiPictured;
	const row = place.parentElement;
	place.remove();
	if (row?.childElementCount === 0) row.remove();
}

/** How tall for its width each picture was, by its path: a very wide one takes only the height it needs next time. */
const SHAPES = tenpiPlugin.id("picture-shapes");
const MOST = 300;

function shapes(): Record<string, number> {
	try {
		const kept: unknown = JSON.parse(localStorage.getItem(SHAPES) ?? "{}");
		return typeof kept === "object" && kept !== null ? (kept as Record<string, number>) : {};
	} catch {
		return {};
	}
}

function keepShape(path: string, shape: number): void {
	try {
		const kept = Object.entries(shapes()).filter(([known]) => known !== path);
		localStorage.setItem(SHAPES, JSON.stringify(Object.fromEntries([...kept, [path, shape]].slice(-MOST))));
	} catch {
		// Storage refused: a wide picture keeps the full height.
	}
}

const NONE = [] as const;

function Picture({ sent }: { readonly sent: Sent }) {
	const { chip, place, workspace, machine, path } = sent;
	const { t } = useMessages(messages);
	const name = useMemo(() => chip.querySelector('[data-file-chip="name"]')?.textContent ?? "", [chip]);
	const hold = useHeld(Files, { workspace, machine }, NONE);
	const files = hold.kind === "ready" ? hold.held.plain : undefined;
	const refused = hold.kind === "failed" || hold.kind === "unavailable";
	const action = useAction();
	const ask = useEffectEvent(action.overlap);
	const [src, setSrc] = useState<string>();
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		if (files === undefined) return;
		const aborted = new AbortController();
		let url: string | undefined;
		void ask(async (ctx) => {
			const context = withAbortSignal(aborted.signal, ctx);
			const { url: at } = await files.download({ path, lasts: "once" }, context);
			const answer = await fetch(at, { signal: aborted.signal });
			if (!answer.ok) throw new Error(`the picture answered ${answer.status}`);
			return await answer.blob();
		}).then((result) => {
			if (aborted.signal.aborted) return;
			if (result.kind === "failed") return setFailed(true);
			url = URL.createObjectURL(result.value);
			setSrc(url);
		});
		return () => {
			aborted.abort();
			if (url !== undefined) URL.revokeObjectURL(url);
		};
	}, [files, path]);
	const shown = !failed && !refused;
	// Its chip comes again where there is no picture to stand for it.
	useLayoutEffect(() => {
		if (shown) return;
		delete chip.dataset.tenpiPictured;
		place.dataset.none = "";
	}, [chip, place, shown]);
	if (!shown) return null;
	return (
		<button
			aria-label={t("openPicture", name)}
			className={styles.picture}
			data-loading={src === undefined ? "" : undefined}
			onClick={() => chip.click()}
			title={name}
			type="button"
		>
			{src === undefined ? null : (
				<img
					alt=""
					onError={() => setFailed(true)}
					onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
						if (naturalWidth > 0) keepShape(path, naturalHeight / naturalWidth);
					}}
					src={src}
				/>
			)}
		</button>
	);
}
