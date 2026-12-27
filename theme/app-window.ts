// The Mac and Windows apps' window without a title bar of its own: the row at its top is the page's, shared with the
// app's own controls (the window's buttons, Back and Forward, the Pi's switcher). The look: app-window.module.css.
//
// Pi keeps a bar over the coding app there, and lays tabs into the window's top row only in a browser. This marks the
// page as Pi does there (`data-title-row` and `data-top-band`, `--band-clear-*`: Pi's layout, pane-splits.tsx), so
// Pi's own styles put the tabs into the row: up in it where every pane at the top has room between the app's controls,
// the session's name and the account; else down below it.

/** On `<html>`, in an app's window: `row`, the coding app shares the top row; `bar`, anything else is under a bar. */
const WINDOW = "data-tenpi-window";

const BAR = '[data-top-bar="desktop"]';
const APP = '[data-coding-app="desktop"]';
const TABS = "[data-pane-tabs]";
/** What the row's places hang on, as it comes and goes. */
const PARTS = `${TABS}, [data-top-bar], [data-coding-app]`;

/** The room many tabs need, which scroll in it, at the usual text size: Pi's own. Fewer need only their own. */
const MANY_TABS = 200;

/** A stretch of the row, in the window's pixels from its left edge, whatever the writing direction. */
export type Span = { readonly left: number; readonly right: number };

/** Whether the page is in an app, which draws controls of its own over it: as Pi's host bridge knows it. */
function inApp(): boolean {
	const { webkit, chrome } = globalThis as {
		readonly webkit?: { readonly messageHandlers?: Record<string, unknown> };
		readonly chrome?: { readonly webview?: unknown };
	};
	return webkit?.messageHandlers?.piHost !== undefined || chrome?.webview !== undefined;
}

/** The widest stretch of `within` that `taken` leaves free, `gap` kept from each; none where they leave nothing. */
export function widestFree(within: Span, taken: readonly Span[], gap: number): Span | undefined {
	let widest: Span | undefined;
	let from = within.left;
	const free = (right: number) => {
		if (right > from && right - from > (widest === undefined ? 0 : widest.right - widest.left))
			widest = { left: from, right };
	};
	for (const each of [...taken].sort((a, b) => a.left - b.left)) {
		free(Math.min(each.left - gap, within.right));
		from = Math.max(from, each.right + gap);
	}
	free(within.right);
	return widest;
}

/** Shares the top row of an app's window with the app's controls, until the returned function is called. */
export function shareWindowRow(): () => void {
	if (!inApp()) return () => {};
	const root = document.documentElement;
	let marked: Element[] = [];
	let watched: Element[] = [];

	const unmark = (kept: readonly Element[] = []) => {
		for (const each of marked) {
			if (kept.includes(each)) continue;
			each.removeAttribute("data-title-row");
			each.removeAttribute("data-top-band");
			if (each instanceof HTMLElement) clear(each);
		}
		marked = [...kept];
	};

	/** Reads where everything stands, then writes; what it reads is the same with the tabs up or down. */
	const place = () => {
		const bar = document.querySelector<HTMLElement>(BAR);
		const app = bar === null ? null : document.querySelector<HTMLElement>(APP);
		write(root, WINDOW, app === null ? "bar" : "row");
		const splits = app?.querySelector<HTMLElement>(":scope > main [data-pane-layout][data-form='split'] > *") ?? null;
		if (bar === null || splits === null) {
			watch([]);
			return unmark();
		}
		// Down, they go up only with room to spare: a notice counting or changing its words doesn't move them each time.
		const spare = splits.getAttribute("data-title-row") === "down" ? 3 : 0;
		if (!splits.hasAttribute("data-title-row")) splits.setAttribute("data-title-row", "down");

		const style = getComputedStyle(bar);
		const row = bar.getBoundingClientRect();
		const free = {
			left: row.left + Number.parseFloat(style.paddingLeft),
			right: row.right - Number.parseFloat(style.paddingRight),
		};
		const taken = [...bar.children].map((slot) => slot.getBoundingClientRect()).filter(({ width }) => width > 0);
		const gap = Number.parseFloat(style.columnGap) || 0;
		const height = Number.parseFloat(getComputedStyle(splits).paddingBlockStart);
		const top = splits.getBoundingClientRect().top + height;
		const atTop = (each: Element) => each.getClientRects().length > 0 && isAt(each.getBoundingClientRect().top, top);
		const layout = splits.parentElement;
		const bands = [...splits.querySelectorAll<HTMLElement>(TABS)].filter(
			({ parentElement: group }) => group !== null && group.closest("[data-pane-layout]") === layout && atTop(group),
		);
		// The panes' widths, the names in the row and on the tabs, the text's size and the window's.
		watch([bar, ...bar.children, splits, ...bands.flatMap((band) => [band.parentElement ?? band, ...listOf(band)])]);
		const rem = Number.parseFloat(getComputedStyle(root).fontSize);
		const clears = bands.map((band) => {
			const pane = (band.parentElement ?? band).getBoundingClientRect();
			const within = { left: Math.max(pane.left, free.left), right: Math.min(pane.right, free.right) };
			const span = widestFree(within, taken, gap);
			const tab = band.querySelector("[data-pane-tab]")?.getBoundingClientRect().height ?? 0;
			const room = Math.min((MANY_TABS * rem) / 16, widthOf(band) + 2 * rem) + spare * rem;
			if (span === undefined || span.right - span.left < room || tab > height) return undefined;
			return { band, left: span.left - pane.left, right: pane.right - span.right };
		});
		const up = clears.length > 0 && clears.every((each) => each !== undefined);
		write(splits, "data-title-row", up ? "up" : "down");
		if (!up) return unmark([splits]);
		// The lines between two panes at the top reach up between their tabs; by the pane beside one, as it moves itself.
		const lines = [...splits.querySelectorAll('[data-pane-divider][data-direction="row"]')].filter(
			(line) => line.closest("[data-pane-layout]") === layout && atTop(line.nextElementSibling ?? line),
		);
		unmark([splits, ...bands, ...lines]);
		for (const each of [...bands, ...lines]) write(each, "data-top-band", "");
		for (const each of clears) {
			if (each === undefined) continue;
			const left = setLength(each.band, "--band-clear-left", each.left);
			const right = setLength(each.band, "--band-clear-right", each.right);
			if (left || right) showTabInUse(each.band);
		}
	};

	const sizes = new ResizeObserver(place);
	const watch = (elements: readonly Element[]) => {
		for (const each of watched) if (!elements.includes(each)) sizes.unobserve(each);
		for (const each of elements) if (!watched.includes(each)) sizes.observe(each);
		watched = [...elements];
	};
	// Before the frame a change comes in is painted: observers run between a change and its paint.
	const parts = new MutationObserver((records) => {
		if (records.some(movesParts)) place();
	});
	parts.observe(document.body, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["data-top-bar", "data-coding-app", "data-collapsed"],
	});
	// The app says where its controls end on `<html>`: other sizes as the window goes full screen and back.
	let area = "";
	const host = new MutationObserver(() => {
		const sides = ["x", "y", "width", "height"].map((name) => root.style.getPropertyValue(`--titlebar-area-${name}`));
		const now = [root.dir, ...sides].join();
		if (now === area) return;
		area = now;
		place();
	});
	host.observe(root, { attributeFilter: ["style", "dir"] });
	place();
	return () => {
		parts.disconnect();
		host.disconnect();
		sizes.disconnect();
		unmark();
		root.removeAttribute(WINDOW);
	};
}

/** Whether a change of the page may move something in the row: a chat's own words, arriving all the time, don't. */
function movesParts({ type, addedNodes, removedNodes }: MutationRecord): boolean {
	if (type === "attributes") return true;
	for (const nodes of [addedNodes, removedNodes])
		for (const node of nodes)
			if (node instanceof Element && (node.matches(PARTS) || node.querySelector(PARTS) !== null)) return true;
	return false;
}

/** The list of `band`'s tabs, as wide as they are, however little of it shows. */
const listOf = (band: Element) => [...band.querySelectorAll('[role="tablist"]')];

/** How wide `band`'s tabs and buttons are together. */
function widthOf(band: Element): number {
	const buttons = [...band.querySelectorAll(":scope > button, [data-pane-group-end] button")];
	return [...listOf(band), ...buttons].reduce((sum, each) => sum + each.getBoundingClientRect().width, 0);
}

const isAt = (one: number, other: number) => Math.abs(one - other) < 1;

function write(element: Element, name: string, value: string): void {
	if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

/** Whether `name` was another length before. */
function setLength(element: HTMLElement, name: string, px: number): boolean {
	const text = `${px}px`;
	if (element.style.getPropertyValue(name) === text) return false;
	element.style.setProperty(name, text);
	return true;
}

/** Scrolls `band`'s tabs to the one in use, which other room for them may have cut. */
function showTabInUse(band: Element): void {
	const tab = band.querySelector("[data-pane-tab][data-active]")?.getBoundingClientRect();
	const scroller = band.querySelector('[role="tablist"]')?.parentElement;
	if (tab === undefined || scroller === null || scroller === undefined) return;
	const shown = scroller.getBoundingClientRect();
	if (tab.right > shown.right) scroller.scrollLeft += tab.right - shown.right;
	else if (tab.left < shown.left) scroller.scrollLeft -= shown.left - tab.left;
}

function clear(band: HTMLElement): void {
	band.style.removeProperty("--band-clear-left");
	band.style.removeProperty("--band-clear-right");
}
