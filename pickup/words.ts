// A session's tile and its last words, placed here when the Tenpi Last Words plugin is on. Named, not imported: a plugin
// builds from its own folder. `test/pi.test.ts` holds the names against that plugin's.

import { plugin, useComponent } from "@earendil-works/pi-roam/v1/web";
import type { ReactNode } from "react";
import type { SessionRow } from "./queue.ts";

const words = plugin("tenpi.words");

/** The session's tile; `children` where the person has tiles off. */
export const SessionTile = words.component<{
	readonly id: string;
	readonly working?: boolean;
	readonly className?: string | undefined;
	readonly children?: ReactNode;
}>("tile");

/** What was said last in the session, on one line; nothing before anything is known. */
export const SessionLine = words.component<{ readonly row: SessionRow; readonly className?: string | undefined }>(
	"line",
);

/** Whether the plugin is on. */
export const useWords = () => useComponent(SessionLine) !== undefined;
