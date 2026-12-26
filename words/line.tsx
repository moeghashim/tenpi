// A session's line where another plugin places it.

import type { LineProps } from "./parts.ts";
import { useLine } from "./use-line.ts";

export function Line({ row, className }: LineProps) {
	const line = useLine(row.row, row);
	if (line === undefined || line.text === "") return null;
	return (
		<span className={className} data-tone={line.tone} dir="auto">
			{line.text}
		</span>
	);
}
