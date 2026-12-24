// The composer's whole field takes the text cursor. Pi's text is only its upper part: a press beside its buttons or on
// its edges does nothing there, though it all looks like one text box (composer-press.module.css shows it as one).

/** What answers a press itself: the text, a button, a chip, anything a plugin adds. */
const OWN = '[role="textbox"], button, a, input, select, textarea, [role="button"], [role="combobox"], [data-chip-id]';

/** Puts the cursor in the composer for a press on its field's empty parts, until the returned function is called. */
export function pressWritesInComposer(): () => void {
	const press = (event: MouseEvent) => {
		if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest(OWN) !== null) return;
		const text = event.target
			.closest("[data-composer-field]")
			?.querySelector<HTMLElement>('[role="textbox"][contenteditable="true"]');
		// Already writing: the cursor stays where it is.
		if (text === null || text === undefined || text.contains(document.activeElement)) return;
		text.focus();
		// Under or beside the text is its end, as in any text box.
		getSelection()?.selectAllChildren(text);
		getSelection()?.collapseToEnd();
	};
	window.addEventListener("mousedown", press);
	return () => window.removeEventListener("mousedown", press);
}
