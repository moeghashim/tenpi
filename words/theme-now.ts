// Whether the page wears one of Tenpi's looks, as the theme plugin says on `<html>`: Pi's own look keeps Pi's own rows.

import { useSyncExternalStore } from "react";

const LOOKS = ["data-tenpi-theme", "data-soft-theme"];

const heard = new Set<() => void>();
let observer: MutationObserver | undefined;

function subscribe(listener: () => void): () => void {
	heard.add(listener);
	if (observer === undefined) {
		observer = new MutationObserver(() => {
			for (const each of heard) each();
		});
		observer.observe(document.documentElement, { attributes: true, attributeFilter: LOOKS });
	}
	return () => {
		heard.delete(listener);
		if (heard.size > 0) return;
		observer?.disconnect();
		observer = undefined;
	};
}
const read = () => LOOKS.some((look) => document.documentElement.hasAttribute(look));

export const useTenpi = () => useSyncExternalStore(subscribe, read, read);
