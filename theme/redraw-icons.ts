// Redraws Pi's icons as thin outlines (`icons.ts`) while a theme asks for it. The components stay Pi's: each drawn path
// is given another shape, and its own back at the end. The way is Oleg Mayhopar's, from i-need-to-pi.

import { ICONS, keyOf } from "./icons.ts";

/** What a line drawing's path has that Pi's filled one doesn't. */
const LINE = {
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "1.5",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"vector-effect": "non-scaling-stroke",
} as const;

const PATHS = "svg > path:only-child";

/** Redraws every icon on the page and each that comes, until the returned function is called. */
export function redrawIcons(): () => void {
	const undo = new Map<SVGPathElement, () => void>();
	const redraw = (path: SVGPathElement) => {
		const svg = path.parentElement;
		const old = path.getAttribute("d");
		const drawn = old === null ? undefined : ICONS.get(keyOf(old));
		if (svg === null || old === null || drawn === undefined) return;
		const viewBox = svg.getAttribute("viewBox") ?? "";
		undo.set(path, () => {
			svg.setAttribute("viewBox", viewBox);
			delete svg.dataset.tenpiIcon;
			// Pi may have drawn another shape since: only the one put there goes.
			if (path.getAttribute("d") === drawn) path.setAttribute("d", old);
			for (const name of Object.keys(LINE)) path.removeAttribute(name);
		});
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.dataset.tenpiIcon = "";
		path.setAttribute("d", drawn);
		for (const [name, value] of Object.entries(LINE)) path.setAttribute(name, value);
	};
	const within = (node: ParentNode) => {
		for (const path of node.querySelectorAll<SVGPathElement>(PATHS)) redraw(path);
	};
	within(document);
	// Before the frame they come in is painted: observers run between a change and its paint.
	const observer = new MutationObserver((changes) => {
		for (const { addedNodes, target, type } of changes) {
			if (type === "attributes") {
				if (target instanceof SVGPathElement && target.matches(PATHS)) redraw(target);
				continue;
			}
			for (const node of addedNodes) if (node instanceof Element) within(node.parentElement ?? node);
		}
		for (const path of undo.keys()) if (!path.isConnected) undo.delete(path);
	});
	observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["d"] });
	return () => {
		observer.disconnect();
		for (const back of undo.values()) back();
	};
}
