// Scrolling over a run's line moves the chat. Pi's line takes the wheel for itself and rolls through its steps in
// place, so the chat stops wherever the pointer meets one; its steps stay a click away, in a list that scrolls.

/** The runs' lines, and the list they stand in. */
const LINE = "[data-transcript-activity]";
const LIST = "[data-transcript-scroller]";

/** Keeps the wheel from the runs' lines until the returned function is called. */
export function scrollPastActivity(): () => void {
	const pass = (event: WheelEvent) => {
		if (!event.isTrusted || !(event.target instanceof Element)) return;
		const list = event.target.closest(LINE)?.closest(LIST);
		if (list === null || list === undefined) return;
		// Before the line hears it. Nothing prevents its default, so the browser scrolls the list.
		event.stopPropagation();
		// The list itself follows the reader's wheel (it stops following the chat's end): told what it missed.
		list.dispatchEvent(
			new WheelEvent("wheel", { deltaX: event.deltaX, deltaY: event.deltaY, deltaMode: event.deltaMode }),
		);
	};
	window.addEventListener("wheel", pass, { capture: true, passive: true });
	return () => window.removeEventListener("wheel", pass, { capture: true });
}
