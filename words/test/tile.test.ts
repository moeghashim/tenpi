// A tile is made from its session's id alone: always the same, and never in a color that means something else.

import assert from "node:assert/strict";
import { it } from "node:test";
import { tileOf } from "../tile-of.ts";

const ids = Array.from({ length: 2000 }, (_, at) => `01a2b1fd-974e-7372-9b8b-${at.toString(16).padStart(12, "0")}`);

it("gives an id the same tile every time, and ids different ones", () => {
	assert.deepEqual(tileOf("a"), tileOf("a"));
	const kinds = new Set(ids.map((id) => JSON.stringify(tileOf(id))));
	assert.ok(kinds.size > 1500, `${kinds.size} different tiles`);
});

it("has no blue, violet or red", () => {
	for (const { hue } of ids.map(tileOf)) assert.ok((hue > 30 && hue < 200) || (hue > 335 && hue < 350), String(hue));
});
