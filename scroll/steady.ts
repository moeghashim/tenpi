// The head script (see `server.ts`), and the attribute it puts on `<html>` for the stylesheet.

const STEADY = "data-tenpi-steady-scroll";

/** Only WebKit is Apple's by vendor: Chromium keeps the reader's row well, and is left alone. */
export const HEAD_SCRIPT = `(() => {
	try {
		if (!navigator.vendor.startsWith("Apple") || !CSS.supports("overflow-anchor", "auto")) return;
		const supports = CSS.supports.bind(CSS);
		CSS.supports = (...asked) => (asked.length === 2 && asked[0] === "overflow-anchor" ? false : supports(...asked));
		document.documentElement.setAttribute("${STEADY}", "");
	} catch {}
})();`;

/** Whether this page needs the head script and was loaded without it. */
export function missing(): boolean {
	return (
		navigator.vendor.startsWith("Apple") &&
		CSS.supports("overflow-anchor", "auto") &&
		!document.documentElement.hasAttribute(STEADY)
	);
}
