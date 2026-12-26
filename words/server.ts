// Keeps the last words each session's worker reports, one row a session, and gives them to those who may read it. Seeing
// a session in a list is less than reading it, so a place in the list is not enough here.

import {
	type Admission,
	type AdmitSelf,
	allow,
	constant,
	defineFacet,
	deny,
	eq,
	json,
	method,
	obj,
	type PiRoamPrincipal,
	queries,
	query,
	SessionId,
	type Watchable,
} from "@earendil-works/pi-roam/v1";
import { callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { LastWords, Reports, Words } from "./own.ts";
import { SessionRemoved } from "./pi.server.ts";
import { Preferences } from "./pi.ts";
import { wordsPlugin } from "./plugin.ts";
import { SessionTiles } from "./preferences.ts";

const Rows = wordsPlugin.table("last", {
	version: 1,
	columns: { session: SessionId, words: json(Words, { version: 1 }) },
	key: ["session"],
});

/** Every session's last words. It checks no caller: the two objects over it do. */
export const Store = wordsPlugin.local("store", {
	version: 1,
	params: {},
	members: {
		words: queries(Words, { ofSession: obj({ session: SessionId }) }),
		put: method(obj({ session: SessionId, words: Words })),
		forget: method(obj({ session: SessionId })),
	},
});

export default defineFacet((host, self) => {
	self.contribute(Preferences, [SessionTiles]);
	host.serve(Store, (_params, self) => {
		const rows = self.table(Rows);
		return {
			words: self.queries(
				rows,
				{ reads: ["words"], map: ({ words }) => words },
				{ ofSession: ({ session }: { session: SessionId }) => query(Rows).where((c) => eq(c.session, session)) },
			),
			put: ({ session, words }, ctx) =>
				self.tx(async (tx) => {
					// A worker says them again whenever it starts.
					const had = (await tx.get(rows, { session }))?.words;
					if (JSON.stringify(had) !== JSON.stringify(words)) tx.put(rows, { session, words });
					return null;
				}, ctx),
			forget: ({ session }, ctx) =>
				self.tx(async (tx) => {
					tx.delete(rows, { session });
					return null;
				}, ctx),
		};
	});
	host.serve(
		Reports,
		(_params, _principal, { session }, self) => {
			const store = self.get(Store, {});
			return { report: (words, ctx) => store.put({ session, words }, ctx) };
		},
		{
			admit: (_params, principal) =>
				constant(
					principal.kind === "worker"
						? allow({ session: principal.session })
						: deny("words: a session's worker only"),
				),
		},
	);
	host.serve(
		LastWords,
		({ session }, _principal, _admitted, self) => {
			const found = self.liveQuery(self.get(Store, {}).words.ofSession, { session }, { first: 1 });
			return { words: self.derive([found], ([{ rows }]) => rows[0] ?? null) };
		},
		{ admit: admitReader },
	);
	self.contribute(SessionRemoved, async (session, ctx) => {
		await (await ctx.get(Store, {})).forget({ session }, ctx);
	});
});

const READER = allow({});
const NO_READER: Admission<never> = deny("words: no Read on this session's agent");

/** The words are the transcript's: only a person with Read on the session's agent gets them, for as long as they have it. */
function admitReader(
	{ session }: { readonly session: SessionId },
	principal: PiRoamPrincipal,
	self: AdmitSelf,
): Watchable<Admission<Record<string, never>>> {
	if (principal.kind !== "person") return constant(NO_READER);
	const { answer } = self.get(SessionAccess, { session, callerKey: callerKey(principal) });
	return self.derive([answer], ([given]) => (given?.ticks.includes("read") === true ? READER : NO_READER));
}
