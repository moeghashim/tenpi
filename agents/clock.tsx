// Times that go on by themselves: how long a run lasts and how long ago something was. One clock each for the page,
// ticking only while something shows it.

import { type EpochMs, NO_TIME } from "@earendil-works/pi-roam/v1";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { useSyncExternalStore } from "react";
import { messages } from "./messages.ts";

const seconds = clock(1000);
const minutes = clock(60_000);

/** The time since `from`, by the second. Not read out: a word that changes each second would never end. */
export function Elapsed({ from }: { readonly from: EpochMs }) {
	const { t } = useMessages(messages);
	const now = useSyncExternalStore(seconds.subscribe, seconds.read);
	return <span aria-hidden>{t("duration", Math.max(0, Math.floor((now - from) / 1000)))}</span>;
}

/** How long ago `at` was, in its largest unit ("4m"); nothing for a time never set. */
export function Ago({ at }: { readonly at: EpochMs }) {
	const { t, locale } = useMessages(messages);
	const now = useSyncExternalStore(minutes.subscribe, minutes.read);
	if (at === NO_TIME) return null;
	const passed = Math.floor((now - at) / 60_000);
	if (passed < 1) return t("now");
	const [count, unit] =
		passed < 60
			? [passed, "minute"]
			: passed < 24 * 60
				? [Math.floor(passed / 60), "hour"]
				: [Math.floor(passed / (24 * 60)), "day"];
	return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(count);
}

function clock(step: number) {
	const listeners = new Set<() => void>();
	let timer: ReturnType<typeof setInterval> | undefined;
	return {
		read: () => Math.floor(Date.now() / step) * step,
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			timer ??= setInterval(() => {
				for (const tell of listeners) tell();
			}, step);
			return () => {
				listeners.delete(listener);
				if (listeners.size > 0) return;
				clearInterval(timer);
				timer = undefined;
			};
		},
	};
}
