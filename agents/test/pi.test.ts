// The parts of Pi named in `pi*.ts` against Pi's own: one of another shape is refused when Pi runs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inputDraft } from "@earendil-works/pi-roam/v1/harness";
import * as PiServer from "@earendil-works/pi-roam/v1/server/sessions";
import * as Sessions from "@earendil-works/pi-roam/v1/sessions";
import { SubagentToolsKind } from "@earendil-works/pi-roam/v1/subagents";
import * as PiHarness from "@earendil-works/pi-roam/v1/worker/harness";
import { SessionRemoved } from "../pi.server.ts";
import { ProviderModels } from "../pi.ts";
import * as Harness from "../pi.worker.ts";
import { AgentKind } from "../pi-agent.ts";

/** Pi keeps this one to itself: read from beside the contract. */
const own = new URL("own.js", import.meta.resolve("@earendil-works/pi-roam/v1/providers"));

test("names Pi's objects as Pi declares them", async () => {
	assert.equal(AgentKind.contract.fingerprint, Sessions.AgentKind.contract.fingerprint);
	const { ModelProviderModels } = await import(own.href);
	assert.equal(ProviderModels.fingerprint, ModelProviderModels.fingerprint);
});

test("names Pi's registries, tools and entries as Pi does", () => {
	assert.equal(SessionRemoved.name, PiServer.SessionRemoved.name);
	assert.equal(Harness.HarnessPlugins.name, PiHarness.HarnessPlugins.name);
	assert.equal(Harness.SessionHarness.name, PiHarness.SessionHarness.name);
	assert.equal(Harness.SessionSettings.name, PiHarness.SessionSettings.name);
	const form = SubagentToolsKind.name.replaceAll(".", "__");
	assert.deepEqual([Harness.SPAWN_TOOL, Harness.SEND_TOOL], [`${form}__spawn`, `${form}__send`]);
	const draft = inputDraft({ kind: "plugin", plugin: "a.b" as never, name: "x" }, "hi", []);
	assert.equal(draft.entry.kind, Harness.INPUT_ENTRY);
});
