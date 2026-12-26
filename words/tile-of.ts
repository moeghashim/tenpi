// The shape and color of a session's tile, both made from its id. The shapes and how they are made are Mert Deveci's
// faces, from Beautiful Roam (MIT, see THIRD-PARTY-NOTICES.md), in other colors.

export type Dot = readonly [column: number, row: number];

/** The tiles' hues. None is blue, violet or red: those say that an agent works, what a person said and that something failed. */
const HUES = [38, 62, 88, 116, 146, 170, 194, 342] as const;

/** Every row of five that reads the same from both sides, as its dots' columns: a tile is five of them. */
const ROWS = [[], [2], [1, 3], [1, 2, 3], [0, 4], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]] as const;

/** The fewest and the most dots a shape has: fewer is no shape, more is a block. */
const DOTS = { least: 9, most: 15 } as const;

export function tileOf(id: string): { readonly hue: number; readonly dots: readonly Dot[] } {
	const random = numbersFrom(id);
	const hue = HUES[random() % HUES.length] as number;
	for (;;) {
		const dots = Array.from({ length: 5 }, (_, row) =>
			(ROWS[random() % ROWS.length] ?? []).map((column): Dot => [column, row]),
		).flat();
		if (dots.length >= DOTS.least && dots.length <= DOTS.most) return { hue, dots };
	}
}

/** An endless, repeatable run of whole numbers for `seed` (FNV-1a into mulberry32). */
function numbersFrom(seed: string): () => number {
	let state = 0x811c9dc5;
	for (let at = 0; at < seed.length; at++) state = Math.imul(state ^ seed.charCodeAt(at), 0x01000193);
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return (mixed ^ (mixed >>> 14)) >>> 0;
	};
}
