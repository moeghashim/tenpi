// Where the screen's links go.

import type { RequestId, ThingId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { homePath, type Links, useLinks } from "@earendil-works/pi-roam/v1/web";
import { useMemo } from "react";
import { CodingApp, HomeApp, TourApp } from "./pi.ts";
import type { Item } from "./queue.ts";

/** Pi's own Home, whichever app Pi starts with. */
export const HOME = homePath([], HomeApp);
/** The tour, where its owner left it. */
export const TOUR = homePath(["coding"], TourApp);

type To = Parameters<Links["open"]>;

/** The coding app's screens have no names of their own for others: these are its pieces of the address. */
const coding = (...piece: string[]) => ({ kind: "app", app: CodingApp, piece }) as const;

/** A session in the app its place opens with: a move without a word stays in this one. */
const toSession = (workspace: WorkspaceId): To => [{ kind: "workspace", workspace }, { kind: "default" }];
const toItem = (pi: WorkspaceId, item: Item): To =>
	item.kind === "ask" ? toRequest(pi, item.key) : toSession(item.key);
const toRequest = (pi: WorkspaceId, request: RequestId): To => [
	{ kind: "workspace", workspace: pi },
	coding("~inbox", request),
];

export function usePlaces(pi: WorkspaceId) {
	const links = useLinks();
	return useMemo(() => {
		const root = { kind: "workspace", workspace: pi } as const;
		return {
			item: (item: Item) => links.href(...toItem(pi, item)),
			openItem: (item: Item) => links.open(...toItem(pi, item)),
			session: (workspace: WorkspaceId) => links.href(...toSession(workspace)),
			coding: links.href(root, coding()),
			newSession: links.href(root, coding("~new", pi)),
			settings: links.href(root, coding("~settings")),
			defaults: (thing: ThingId) => links.href({ kind: "thing", workspace: pi, thing }, coding("~settings")),
		};
	}, [links, pi]);
}

export type Places = ReturnType<typeof usePlaces>;
