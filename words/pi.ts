// The parts of Pi's preferences this plugin uses on both sides, named here instead of imported from their contract: Pi
// refuses to build a contract import when it was started through a path spelled in another case than the folder's
// (`Application Support/Pi` over `Application Support/pi`). The names and shapes are Pi's own, so they are the same
// objects. The way around it is Oleg Mayhopar's, from i-need-to-pi.

import {
	checkValue,
	int,
	type JsonValue,
	method,
	obj,
	PersonId,
	type Preference,
	plugin,
	Server,
	str,
	unknown,
	VIEW_ID_PATTERN,
} from "@earendil-works/pi-roam/v1";
import type * as ServerPreferences from "@earendil-works/pi-roam/v1/server/preferences";

const preferences = plugin("pi.preferences");

/** The person's value of one preference, live (`@earendil-works/pi-roam/v1/preferences`). */
export const MyPreferences = preferences.remote("mine", {
	version: 1,
	params: { key: str({ pattern: VIEW_ID_PATTERN }) },
	hostAddress: () => Server(),
	admission: obj({ person: PersonId }),
	state: { current: obj({ version: int(), value: unknown() }) },
	methods: { set: method(obj({ version: int(), value: unknown() })) },
});

/** Where a server facet declares its preferences (`/v1/server/preferences`). */
export const Preferences: typeof ServerPreferences.Preferences = preferences.registry("declarations", { version: 1 });

/** `current` as `preference`'s value; its default for none, another version's or one that doesn't fit. */
export function preferenceValue<T extends JsonValue>(
	preference: Preference<T>,
	current: { readonly version: number; readonly value: unknown },
): T {
	if (current.version !== preference.version || checkValue(preference.schema, current.value) !== undefined)
		return preference.default;
	// Its schema just checked it.
	return current.value as T;
}
