// The time as the screen reads it, a step every `step` milliseconds while the page shows.

import { useEffect, useState } from "react";

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;

export function useNow(step: number): number {
	const [now, setNow] = useState(Date.now);
	useEffect(() => {
		const tick = () => {
			if (document.visibilityState === "visible") setNow(Date.now());
		};
		const timer = setInterval(tick, step);
		document.addEventListener("visibilitychange", tick);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", tick);
		};
	}, [step]);
	return now;
}

/** How long ago `at` was, in minutes, hours or days ("4m"); none under a minute. */
export function ago(at: number, now: number, locale: string | undefined): string | undefined {
	const minutes = Math.floor((now - at) / MINUTE);
	if (minutes < 1) return undefined;
	const [count, unit] =
		minutes < 60
			? [minutes, "minute"]
			: minutes < 24 * 60
				? [Math.floor(minutes / 60), "hour"]
				: [Math.floor(minutes / (24 * 60)), "day"];
	return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(count);
}
