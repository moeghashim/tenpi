// A value one part of the page follows and many rows read: each row draws again only when its own answer changes.

import { useSyncExternalStore } from "react";

export type Kept<T> = {
	set(value: T): void;
	/** What `read` takes of the value, live. */
	use<R>(read: (value: T) => R): R;
};

export function kept<T>(initial: T): Kept<T> {
	let now = initial;
	const heard = new Set<() => void>();
	const subscribe = (listener: () => void) => {
		heard.add(listener);
		return () => heard.delete(listener);
	};
	return {
		set: (value) => {
			if (Object.is(value, now)) return;
			now = value;
			for (const listener of heard) listener();
		},
		use: (read) => {
			const get = () => read(now);
			return useSyncExternalStore(subscribe, get, get);
		},
	};
}
