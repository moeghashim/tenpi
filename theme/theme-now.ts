// Which look the page wears now, for the parts that draw differently in Tenpi's. `theme.tsx` says it.

import { useSyncExternalStore } from "react";
import type { ColorThemeValue } from "./preferences.ts";
import { remembered } from "./remembered.ts";

let now: ColorThemeValue | undefined;
const heard = new Set<() => void>();

export function wears(theme: ColorThemeValue): void {
	if (now === theme) return;
	now = theme;
	for (const listener of heard) listener();
}

const subscribe = (listener: () => void) => {
	heard.add(listener);
	return () => heard.delete(listener);
};
const read = () => (now ?? remembered()) !== "pi";

/** Whether one of Tenpi's looks is on. */
export const useTenpi = () => useSyncExternalStore(subscribe, read, read);
