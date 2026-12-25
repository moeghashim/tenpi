// The plan limits Tenpi Limits keeps, read here when that plugin is on. Named, not imported: a plugin builds from its own
// folder. `test/pi.test.ts` holds the declaration against that plugin's.

import { arr, int, nul, num, obj, oneOf, plugin, Server, type Static, str, union } from "@earendil-works/pi-roam/v1";

const Limit = obj({ label: str({ max: 100 }), used: int({ min: 0 }), resetsAt: union([num(), nul()]) });
export type Limit = Static<typeof Limit>;

const Account = obj({
	provider: str({ max: 200 }),
	type: oneOf("anthropic", "openai-codex"),
	email: union([str({ max: 320 }), nul()]),
	plan: union([str({ max: 60 }), nul()]),
	limits: arr(Limit),
	at: num(),
});
export type Account = Static<typeof Account>;

export const Limits = plugin("tenpi.limits").remote("limits", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: { accounts: arr(Account) },
});

/** What of `limit` is used at `now`: nothing once it started again after it was read. */
export const usedAt = (limit: Limit, now: number) =>
	limit.resetsAt !== null && limit.resetsAt <= now ? 0 : limit.used;

/** The limit closest to its end, those of a single model ("Weekly · Opus") aside when there are others. */
export function tightest(limits: readonly Limit[], now: number): Limit | undefined {
	const wide = limits.filter(({ label }) => !label.includes(" · "));
	return (wide.length > 0 ? wide : limits).toSorted((a, b) => usedAt(b, now) - usedAt(a, now))[0];
}
