// What the plugin offers other plugins' pages: a session's tile and its line. A page that places them (Pick Up) shows
// nothing for them while this plugin is off.

import type { SelectionRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { plugin } from "@earendil-works/pi-roam/v1/web";
import type { TileProps } from "./tile.tsx";

export type LineProps = {
	/** The session as its list has it. */
	readonly row: Pick<SelectionRow<WorkspaceId>, "row" | "attention" | "summary" | "marks">;
	readonly className?: string | undefined;
};

const words = plugin("tenpi.words");

export const SessionTile = words.component<TileProps>("tile");
export const SessionLine = words.component<LineProps>("line");
