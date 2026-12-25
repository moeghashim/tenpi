// ↓ and ↑ go through what the screen can open. The desktop app and Safari leave links out of Tab's way unless the person
// changed a setting, and most of this screen is links.

import { type RefObject, useEffect } from "react";

const STOPS = 'a[href], button:not([tabindex="-1"], :disabled), [role="switch"]';

/** Whether a menu or a sheet over the page has the keyboard, also when nothing in it does. */
export const covered = () => document.querySelector("[role=dialog], [role=menu], [role=listbox]") !== null;

export const plain = (event: KeyboardEvent) =>
	!(event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.isComposing);

export function useArrows(screen: RefObject<HTMLElement | null>): void {
	useEffect(() => {
		const press = (event: KeyboardEvent) => {
			const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
			const { current } = screen;
			const { target } = event;
			if (step === 0 || current === null || !(target instanceof Element) || !plain(event) || covered()) return;
			const inside = current.contains(target);
			// Elsewhere on the page the arrows are its own.
			if (!inside && !target.contains(current)) return;
			const stops = [...current.querySelectorAll<HTMLElement>(STOPS)];
			const at = inside ? stops.findIndex((stop) => stop.contains(target)) : -1;
			const next = at < 0 ? (step > 0 ? stops[0] : undefined) : stops[at + step];
			if (next === undefined) return;
			event.preventDefault();
			next.focus();
		};
		document.addEventListener("keydown", press);
		return () => document.removeEventListener("keydown", press);
	}, [screen]);
}
