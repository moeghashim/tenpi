// Keeps what the sessions' workers report of their subagents, and gives it to those who may read the session.

import {
	type Admission,
	type AdmitSelf,
	allow,
	constant,
	defineFacet,
	deny,
	eq,
	int,
	json,
	method,
	obj,
	type PiRoamPrincipal,
	queries,
	query,
	SessionId,
	str,
	type Watchable,
} from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { Change, Detail, Details, Reports } from "./own.ts";
import { SessionRemoved } from "./pi.server.ts";
import { agentsPlugin } from "./plugin.ts";

/** So many of a session's subagents, the latest first, have their details shown. */
const SHOWN = 200;

const Rows = agentsPlugin.table("subagents", {
	version: 1,
	columns: {
		session: SessionId,
		conversation: str<ConversationKey>(),
		at: int(),
		detail: json(Detail, { version: 1 }),
	},
	key: ["session", "conversation"],
	indexes: { by_time: ["session", "at"] },
});

/** Every session's subagents. It checks no caller: the two objects over it do. */
export const Store = agentsPlugin.local("store", {
	version: 1,
	params: {},
	members: {
		details: queries(Detail, { ofSession: obj({ session: SessionId }) }),
		put: method(obj({ session: SessionId, change: Change })),
		forget: method(obj({ session: SessionId })),
	},
});

const NOTHING = { task: null, message: null, result: null, took: null } as const;

export default defineFacet((host, self) => {
	host.serve(Store, (_params, self) => {
		const rows = self.table(Rows);
		return {
			details: self.queries(
				rows,
				{ reads: ["detail"], map: ({ detail }) => detail },
				{
					ofSession: ({ session }: { session: SessionId }) =>
						query(Rows)
							.where((c) => eq(c.session, session))
							.orderBy((c) => c.at, "desc"),
				},
			),
			put: ({ session, change }, ctx) =>
				self.tx(async (tx) => {
					const { conversation } = change;
					const had = (await tx.get(rows, { session, conversation }))?.detail ?? { conversation, ...NOTHING };
					tx.put(rows, { session, conversation, at: Date.now(), detail: { ...had, ...change } });
					return null;
				}, ctx),
			forget: ({ session }, ctx) =>
				self.tx(async (tx) => {
					tx.deleteWhere(rows, (c) => eq(c.session, session));
					return null;
				}, ctx),
		};
	});
	host.serve(
		Reports,
		(_params, _principal, { session }, self) => {
			const store = self.get(Store, {});
			return { report: (change, ctx) => store.put({ session, change }, ctx) };
		},
		{
			admit: (_params, principal) =>
				constant(
					principal.kind === "worker"
						? allow({ session: principal.session })
						: deny("agents: a session's worker only"),
				),
		},
	);
	host.serve(
		Details,
		({ session }, _principal, _admitted, self) => {
			const found = self.liveQuery(self.get(Store, {}).details.ofSession, { session }, { first: SHOWN });
			return { details: self.derive([found], ([{ rows }]) => rows) };
		},
		{ admit: admitReader },
	);
	self.contribute(SessionRemoved, async (session, ctx) => {
		await (await ctx.get(Store, {})).forget({ session }, ctx);
	});
});

const READER = allow({});
const NO_READER: Admission<never> = deny("agents: no Read on this session's agent");

/** The texts are the transcript's: only a person with Read on the session's agent gets them, live, never another one. */
function admitReader(
	{ session }: { readonly session: SessionId },
	principal: PiRoamPrincipal,
	self: AdmitSelf,
): Watchable<Admission<Record<string, never>>> {
	if (principal.kind !== "person") return constant(NO_READER);
	const { answer } = self.get(SessionAccess, { session, callerKey: callerKey(principal) });
	return self.derive([answer], ([given]) => (given?.ticks.includes("read") === true ? READER : NO_READER));
}
