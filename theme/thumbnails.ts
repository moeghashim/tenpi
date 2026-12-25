// A picture attached to the composer shows itself in its chip. Pi's chip knows a file by its name only, so the page
// keeps a small copy of each picture as it is pasted, dropped or picked, and gives it to the chip that comes of it: the
// upload's first, then the file's mention that takes its place. Kept by chip id for the tab's life (`sessionStorage`),
// as Pi keeps the draft's chips over a reload. The look: thumbnails.module.css.

import { tenpiPlugin } from "./plugin.ts";

/** A picture's small copy; `url` is undefined until it is drawn. */
type Picture = { readonly name: string; readonly at: number; url: string | undefined };

const FIELD = "[data-composer-field]";
const CHIP = "[data-chip-id]";
const KEPT = tenpiPlugin.id("thumbnails");

/** At most this many are kept: the newest. */
const MOST = 40;
/** The copy's longest side, for a chip's 56 px on a dense screen. */
const SIDE = 192;
/** A picture no chip came of (too large, refused) is forgotten after this long. */
const WAITS_MS = 5_000;

/** Shows the pictures in the composer's chips until the returned function is called. */
export function showThumbnails(): () => void {
	const byChip = new Map<string, Picture>(readKept());
	let coming: Picture[] = [];
	let shown: readonly string[] = [];

	const taken = (files: Iterable<File> | null | undefined) => {
		for (const file of files ?? []) {
			if (!file.type.startsWith("image/")) continue;
			const picture: Picture = { name: file.name, at: Date.now(), url: undefined };
			coming.push(picture);
			void smallCopy(file).then((url) => {
				picture.url = url;
				if (url !== undefined) sweep();
			});
		}
	};

	/** Gives every picture's chip its copy; a new chip takes the picture of the upload it replaced, else a new one. */
	const sweep = () => {
		const chips = [...document.querySelectorAll<HTMLElement>(`${FIELD} ${CHIP}`)];
		const ids = chips.map((chip) => chip.dataset.chipId ?? "");
		const gone = shown.filter((id) => !ids.includes(id));
		coming = coming.filter(({ at }) => Date.now() - at < WAITS_MS);
		for (const [at, chip] of chips.entries()) {
			const id = ids[at] ?? "";
			const name = nameOf(chip);
			if (name === undefined) continue;
			if (!byChip.has(id)) {
				const picture = isUpload(chip) ? firstOf(coming, name) : replaced(gone, byChip, name);
				if (picture !== undefined) byChip.set(id, picture);
			}
			const url = byChip.get(id)?.url;
			if (url === undefined || chip.dataset.thumbnail !== undefined) continue;
			chip.dataset.thumbnail = "";
			chip.style.setProperty("--thumbnail", `url("${url}")`);
			keep(byChip);
		}
		shown = ids;
	};

	const onPaste = (event: ClipboardEvent) => taken(event.clipboardData?.files);
	const onDrop = (event: DragEvent) => taken(event.dataTransfer?.files);
	const onChange = ({ target }: Event) => {
		if (target instanceof HTMLInputElement && target.type === "file" && target.closest(FIELD) !== null)
			taken(target.files);
	};
	window.addEventListener("paste", onPaste, true);
	window.addEventListener("drop", onDrop, true);
	window.addEventListener("change", onChange, true);
	const observer = new MutationObserver((records) => {
		if (records.some(touchesField)) sweep();
	});
	observer.observe(document.body, { childList: true, subtree: true });
	sweep();
	return () => {
		observer.disconnect();
		window.removeEventListener("paste", onPaste, true);
		window.removeEventListener("drop", onDrop, true);
		window.removeEventListener("change", onChange, true);
		for (const chip of document.querySelectorAll<HTMLElement>("[data-thumbnail]")) {
			delete chip.dataset.thumbnail;
			chip.style.removeProperty("--thumbnail");
		}
	};
}

/** Whether a change of the page is one in a composer, or brought one. */
function touchesField({ target, addedNodes }: MutationRecord): boolean {
	if (target instanceof Element && target.closest(FIELD) !== null) return true;
	for (const node of addedNodes) if (node instanceof Element && node.querySelector(FIELD) !== null) return true;
	return false;
}

const isUpload = (chip: Element) => chip.querySelector('[data-chip-kind="upload"]') !== null;

/** The file's name as `chip` says it; undefined for no file's chip, and before its content is drawn. */
function nameOf(chip: Element): string | undefined {
	const label = isUpload(chip)
		? chip.querySelector('[data-chip-kind="upload"] > :nth-child(4)')
		: chip.querySelector('[data-file-chip="place"] ~ [data-file-chip="name"]');
	return label?.textContent ?? undefined;
}

/** Takes the first of `pictures` named `name` out of them. */
function firstOf(pictures: Picture[], name: string): Picture | undefined {
	const at = pictures.findIndex((picture) => picture.name === name);
	return at === -1 ? undefined : pictures.splice(at, 1)[0];
}

/** Takes the picture of the first chip of `gone` named `name`: the upload a mention came of. */
function replaced(gone: string[], byChip: Map<string, Picture>, name: string): Picture | undefined {
	const at = gone.findIndex((id) => byChip.get(id)?.name === name);
	const [id] = at === -1 ? [] : gone.splice(at, 1);
	return id === undefined ? undefined : byChip.get(id);
}

/** `file` drawn small, as a data URL; undefined for one the browser can't draw. */
async function smallCopy(file: File): Promise<string | undefined> {
	const source = URL.createObjectURL(file);
	try {
		const image = new Image();
		image.src = source;
		await image.decode();
		const scale = Math.min(1, SIDE / Math.max(image.naturalWidth, image.naturalHeight));
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
		canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
		const context = canvas.getContext("2d");
		if (context === null) return undefined;
		// A picture with holes in it stands on white, as in a viewer.
		context.fillStyle = "#fff";
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.drawImage(image, 0, 0, canvas.width, canvas.height);
		return canvas.toDataURL("image/jpeg", 0.85);
	} catch {
		return undefined;
	} finally {
		URL.revokeObjectURL(source);
	}
}

/** The copies kept in this tab, by chip id; none where storage is refused or holds something else. */
function readKept(): [string, Picture][] {
	try {
		const kept: unknown = JSON.parse(sessionStorage.getItem(KEPT) ?? "[]");
		if (!Array.isArray(kept)) return [];
		return kept.flatMap((each): [string, Picture][] => {
			const [id, name, url] = Array.isArray(each) ? each : [];
			if (typeof id !== "string" || typeof name !== "string" || typeof url !== "string") return [];
			return url.startsWith("data:image/jpeg;base64,") ? [[id, { name, at: 0, url }]] : [];
		});
	} catch {
		return [];
	}
}

function keep(byChip: ReadonlyMap<string, Picture>): void {
	try {
		const drawn = [...byChip].filter(([, { url }]) => url !== undefined).slice(-MOST);
		sessionStorage.setItem(KEPT, JSON.stringify(drawn.map(([id, { name, url }]) => [id, name, url])));
	} catch {
		// Storage full or refused: the chips show their icons again after a reload.
	}
}
