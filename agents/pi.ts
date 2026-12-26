// Pi's own parts this plugin uses, named here instead of imported from their contracts: Pi's builder refuses those
// imports ("outside the plugin's root") when Pi was started through a path spelled in another case than the folder's
// (`Application Support/Pi` over `Application Support/pi`). Pi binds an object only to a declaration of the same shape as
// its own, so each is whole; `test/pi.test.ts` holds them against Pi's. Types still come from the contracts, which costs
// nothing at run time. The way around it is Oleg Mayhopar's, from i-need-to-pi; the session's parts follow Dan
// Bachelder's Threads (both MIT, see THIRD-PARTY-NOTICES.md).

import {
	arr,
	bool,
	EpochMs,
	listOf,
	lit,
	nul,
	num,
	obj,
	oneOf,
	plugin,
	Server,
	str,
	union,
} from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { ModelId, ProviderId } from "@earendil-works/pi-roam/v1/providers";
import { messages } from "./messages.ts";

/** A tick's label is no part of what Pi compares. */
export const tick = messages.message("tick");

/** A conversation's key. */
export const Key = str<ConversationKey>({ max: 20, pattern: "^[1-9][0-9]*$" });

const Thinking = oneOf("off", "minimal", "low", "medium", "high", "xhigh", "max");

export const ModelOrNull = union([
	obj({
		provider: str({ max: 200 }),
		model: str({ max: 200 }),
		thinking: Thinking,
	}),
	nul(),
]);

/** One model provider's models, for their names. */
export const ProviderModels = plugin("pi.providers").remote("model-provider-models", {
	version: 2,
	params: { provider: str<ProviderId>() },
	hostAddress: () => Server(),
	admission: obj({}),
	state: {
		providerName: str(),
		refreshedAt: union([
			obj({ kind: lit("none") }),
			obj({ kind: lit("never") }),
			obj({ kind: lit("refreshed"), at: EpochMs }),
		]),
		defined: str(),
		models: listOf(
			obj({
				model: str<ModelId>(),
				name: str(),
				reasoning: bool(),
				thinkingLevels: arr(Thinking),
				contextWindow: num(),
				cost: obj({ input: num(), output: num(), cacheRead: num(), cacheWrite: num() }),
			}),
		),
	},
});
