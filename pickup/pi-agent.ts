// A session's agent thing as Pi declares it, whole for the reason `pi.ts` gives, though only its runs are read here.
// After Dan Bachelder's Threads (MIT, see THIRD-PARTY-NOTICES.md).

import {
	arr,
	bool,
	type EpochMs,
	editor,
	FolderPath,
	int,
	listOf,
	lit,
	map,
	method,
	nul,
	obj,
	opt,
	participant,
	plugin,
	str,
	TypedPath,
	union,
	unknown,
	viewer,
} from "@earendil-works/pi-roam/v1";
import type { MachineId } from "@earendil-works/pi-roam/v1/environments";
import { Key, ModelOrNull, tick } from "./pi.ts";

const Machine = str<MachineId>({ min: 1, max: 200 });
const Location = obj({ machine: Machine, folder: FolderPath });
const LocationOrNull = union([Location, nul()]);
const LocationInputOrNull = union([obj({ machine: Machine, folder: TypedPath }), nul()]);

const POLICY = {
	enabled: opt(bool()),
	reserveTokens: opt(int({ min: 0 })),
	keepRecentTokens: opt(int({ min: 0 })),
	backgroundTokens: opt(int({ min: 0 })),
};
const CompactionOrNull = union([obj({ ...POLICY, modelOverrides: opt(map(obj(POLICY))) }), nul()]);

const Step = union([
	obj({ kind: lit("thinking") }),
	obj({ kind: lit("tools"), names: arr(str()) }),
	obj({ kind: lit("compacting") }),
	obj({ kind: lit("working") }),
]);

const CONVERSATION = {
	conversation: Key,
	name: str({ max: 200 }),
	model: ModelOrNull,
	location: LocationOrNull,
	run: union([
		obj({
			kind: lit("busy"),
			work: opt(obj({ startedAt: int<EpochMs>({ min: 0 }), rounds: int({ min: 0 }), step: Step })),
		}),
		obj({ kind: lit("failed"), reason: str({ max: 200 }), detail: opt(str()) }),
		obj({ kind: lit("stopped"), reason: opt(str({ max: 200 })) }),
		obj({ kind: lit("idle") }),
	]),
	lastActivityAt: int<EpochMs>({ min: 0 }),
};
const Subagent = obj({ ...CONVERSATION, forked: bool() });

const Tools = union([arr(str({ min: 1, max: 200 })), nul()]);
const Reply = map(unknown());
const Name = str({ min: 1, max: 200 });
const ForkedAt = int({ min: 1 });

/** A session's agents: its conversations, each with its run. */
export const AgentKind = plugin("pi.sessions").thing("agent", {
	version: 1,
	input: obj({
		model: ModelOrNull,
		location: union([
			obj({ kind: lit("at"), location: Location }),
			obj({ kind: lit("scratch"), location: Location }),
			obj({ kind: lit("nowhere") }),
		]),
		standIn: opt(str({ max: 200 })),
	}),
	state: {
		conversations: listOf(obj(CONVERSATION)),
		model: ModelOrNull,
		location: LocationOrNull,
		settings: listOf(
			obj({
				conversation: Key,
				model: opt(ModelOrNull),
				location: opt(LocationOrNull),
				compaction: opt(CompactionOrNull),
				tools: opt(Tools),
				name: opt(Name),
				forkedAt: opt(ForkedAt),
				reply: opt(Reply),
			}),
		),
		main: union([Key, nul()]),
		subagents: listOf(Subagent),
		archivedSubagents: listOf(Subagent),
	},
	methods: {
		setModel: method(obj({ conversation: opt(Key), model: ModelOrNull })),
		moveLocation: method(obj({ conversation: opt(Key), location: LocationInputOrNull }), LocationOrNull),
		setCompaction: method(obj({ conversation: Key, compaction: CompactionOrNull })),
		setMain: method(obj({ conversation: Key }), nul()),
		addAgent: method(
			obj({
				conversation: Key,
				name: Name,
				forkedAt: opt(ForkedAt),
				model: opt(ModelOrNull),
				location: opt(LocationInputOrNull),
				tools: opt(Tools),
				reply: opt(Reply),
			}),
			nul(),
		),
		setTools: method(obj({ conversation: Key, tools: Tools }), nul()),
		archiveAgent: method(obj({ conversation: Key, archived: bool() }), nul()),
	},
	ticks: {
		read: { label: tick, for: "all", atLeast: viewer },
		send: { label: tick, for: "people", gives: ["read"] as const, atLeast: participant },
		stop: { label: tick, for: "people", gives: ["read"] as const, atLeast: participant },
		configure: {
			label: tick,
			for: "all",
			gives: ["read", "setModel", "moveLocation", "setCompaction", "setMain"] as const,
			atLeast: editor,
		},
		archive: {
			label: tick,
			for: "all",
			gives: ["read", "archiveAgent"] as const,
			atLeast: participant,
		},
		spawn: {
			label: tick,
			for: "agents",
			gives: ["read", "addAgent", "setTools"] as const,
			atLeast: editor,
		},
	},
});
