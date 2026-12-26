// The files named in `pi-files.ts` against Pi's own: a declaration of another shape is refused when Pi runs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { Files as PiFiles } from "@earendil-works/pi-roam/v1/files";
import { Files } from "../pi-files.ts";

test("names a machine's files as Pi declares them", () => {
	assert.equal(Files.fingerprint, PiFiles.fingerprint);
});
