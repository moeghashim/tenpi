// The sidebar's sessions with a tile and their last words, in Pi's own list and in Threads'. Both draw each row through
// Pi's `RailRowView`, which asks the sidebar's model how a row looks (`RailModel.look`). The model comes to every part of
// the sidebar, so a part of our own, which draws nothing, answers that question for sessions before the rows ask it.
//
// Pi has no other way for this: a kind's look (`CodingRailRows`) is the first plugin's by name, so Pi's own; another
// `RailRowView` would have to bring the row's menu, rename and drag again; another `RailView` would be in Threads' place.
// Everything a row does stays Pi's or Threads', and turned off, Pi makes a new model without us.

import type { ComponentType } from "react";
import { type CodingRailSection, type RailModel, type RailRow, SESSION } from "./pi.web.ts";
import { wordsPlugin } from "./plugin.ts";
import { railLine } from "./rail-line.tsx";

const ours = new WeakSet<RailModel>();
type Parts = {
	readonly line: ComponentType<{ readonly row: RailRow }>;
	readonly mark: ComponentType<{ readonly row: RailRow }>;
};
/** One pair for each look of Pi's: a row's line keeps its state as long as its component is the same. */
const made = new WeakMap<object, Parts>();

function Looks({ model }: { readonly model: RailModel }) {
	if (!ours.has(model)) {
		ours.add(model);
		const { look } = model;
		model.look = (row) => {
			const given = look(row);
			const { line, mark } = given;
			if (row.kind !== "workspace" || row.workspaceKind !== SESSION || line === undefined || mark === undefined)
				return given;
			let parts = made.get(line);
			if (parts === undefined) {
				parts = railLine(line, mark);
				made.set(line, parts);
			}
			return { ...given, ...parts };
		};
	}
	return null;
}

/** After Search, which Threads takes as the first: before any row all the same. */
export const RAIL_PART: CodingRailSection = {
	slot: "header",
	part: wordsPlugin.id("looks"),
	order: 3,
	component: Looks,
};
