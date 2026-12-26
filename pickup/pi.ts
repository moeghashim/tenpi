// Pi's own parts Pick Up reads, named here instead of imported from their contracts: Pi's builder refuses those imports
// ("outside the plugin's root") when Pi was started through a path spelled in another case than the folder's
// (`Application Support/Pi` over `Application Support/pi`). Pi binds an object only to a declaration of the same shape as
// its own, so each is whole; `test/pi.test.ts` holds them against Pi's. Types still come from the contracts, which costs
// nothing at run time. The way around it is Oleg Mayhopar's, from i-need-to-pi; the session's parts follow Dan
// Bachelder's Threads (both MIT, see THIRD-PARTY-NOTICES.md).

import {
	admin,
	arr,
	bool,
	defineSummary,
	EpochMs,
	editor,
	FolderPath,
	int,
	listOf,
	lit,
	method,
	NO_TIME,
	nul,
	num,
	obj,
	oneOf,
	opt,
	plugin,
	Server,
	str,
	TypedPath,
	union,
	unknown,
	ViewId,
	viewer,
	WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import type { MachineId } from "@earendil-works/pi-roam/v1/environments";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { ModelId, ProviderId } from "@earendil-works/pi-roam/v1/providers";
import { messages } from "./messages.ts";

const providers = plugin("pi.providers");
const sessions = plugin("pi.sessions");

/** Pi's apps this screen leads to. */
export const HomeApp = plugin("pi.home").app("app");
export const CodingApp = plugin("pi.coding").app("app");
export const TourApp = plugin("pi.onboarding").app("app");

/** A tick's label is no part of what Pi compares. */
export const tick = messages.message("tick");

/** A conversation's key. */
export const Key = str<ConversationKey>({ max: 20, pattern: "^[1-9][0-9]*$" });

const Machine = str<MachineId>({ min: 1, max: 200 });

const Thinking = oneOf("off", "minimal", "low", "medium", "high", "xhigh", "max");

export const ModelOrNull = union([
	obj({
		provider: str({ max: 200 }),
		model: str({ max: 200 }),
		thinking: Thinking,
	}),
	nul(),
]);

/** What a session's row says of it. */
export const SessionSummary = defineSummary({
	version: 1,
	schema: obj({
		run: oneOf("idle", "busy", "failed", "stopped"),
		reason: opt(str({ max: 200 })),
		busy: int({ min: 0 }),
		answeredAt: int<EpochMs>({ min: 0 }),
		main: Key,
	}),
	fields: ["run", "busy", "answeredAt"],
});

/** A session. */
export const SessionWorkspace = sessions.workspace("session", {
	leaf: true,
	agent: true,
	make: { atLeast: editor },
	input: obj({}),
	summary: SessionSummary,
});

/** The person's read mark on a session: the newest answer they saw there. */
export const ReadAt = sessions.mark("read-at", int<EpochMs>({ min: 0 }), NO_TIME, { rises: true });

const place = (folder: typeof FolderPath | typeof TypedPath) =>
	union([
		union([
			obj({ kind: lit("folder"), location: obj({ machine: Machine, folder }) }),
			obj({ kind: lit("scratch"), machine: Machine }),
		]),
		nul(),
	]);
const ViewOrNull = union([ViewId, nul()]);
const Defaults = obj({ model: ModelOrNull, location: place(FolderPath), shared: bool(), opensWith: ViewOrNull });

/** What new sessions start with. */
export const SessionDefaults = sessions.thing("defaults", {
	version: 1,
	make: { atLeast: { people: editor, agents: admin } },
	override: true,
	appliesOnlyBelow: true,
	state: { defaults: Defaults },
	methods: {
		setFields: method(
			obj({
				model: opt(ModelOrNull),
				location: opt(place(TypedPath)),
				shared: opt(bool()),
				opensWith: opt(ViewOrNull),
			}),
			Defaults,
		),
	},
	ticks: {
		read: { label: tick, gives: ["defaults"] as const, atLeast: viewer },
		edit: { label: tick, gives: ["read", "setFields"] as const, atLeast: { people: editor, agents: admin } },
	},
	input: obj({ defaults: Defaults }),
	seed: {
		name: "Session defaults",
		input: { defaults: { model: null, location: null, shared: true, opensWith: null } },
	},
});

const Provider = str<ProviderId>();
const Model = str<ModelId>();
const ModelInfo = obj({
	model: Model,
	name: str(),
	reasoning: bool(),
	thinkingLevels: arr(Thinking),
	contextWindow: num(),
	cost: obj({ input: num(), output: num(), cacheRead: num(), cacheWrite: num() }),
});
const TypedModel = oneOf("image", "classifier");
const NAMES = { provider: Provider, name: str(), providerName: str() };
const Query = opt(str({ max: 200 }));

/** The model providers a workspace's sessions may use. */
export const SessionModels = providers.remote("session-models", {
	version: 2,
	params: { workspace: WorkspaceId, agents: oneOf("own", "new") },
	hostAddress: () => Server(),
	admission: obj({}),
	state: {
		complete: bool(),
		providers: arr(Provider),
		listed: listOf(obj({ provider: Provider, name: str(), at: int() })),
	},
	methods: {
		definition: method(obj({ provider: Provider, model: Model }), unknown()),
		list: method(obj({ query: Query }), arr(obj({ ...NAMES, models: arr(ModelInfo) }))),
		typed: method(
			obj({ type: TypedModel, query: Query }),
			arr(
				obj({
					...NAMES,
					models: arr(
						obj({ type: TypedModel, model: Model, name: str(), input: arr(str()), output: opt(arr(str())) }),
					),
				}),
			),
		),
	},
	ticks: { worker: { gives: ["definition", "list", "typed"] as const } },
});

/** One model provider's models. */
export const ProviderModels = providers.remote("model-provider-models", {
	version: 2,
	params: { provider: Provider },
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
		models: listOf(ModelInfo),
	},
});
