// The model provider named in `worker.ts` against Pi's own: named otherwise, Pi gives the rings nothing.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";

test("names Pi's model provider as Pi declares it", async () => {
	const worker = await readFile(new URL("../worker.ts", import.meta.url), "utf8");
	const [, version, fingerprint] = /version: (\d+),\n\tfingerprint: "(\w+)"/.exec(worker) ?? [];
	assert.deepEqual(
		[Number(version), fingerprint],
		[ModelProvider.identity.version, ModelProvider.identity.fingerprint],
	);
});
