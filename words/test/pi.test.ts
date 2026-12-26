// The parts of Pi named in `pi*.ts` against Pi's own, and Pick Up's names of this plugin's parts against them: one of
// another shape or name is refused, or draws nothing, when Pi runs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inputDraft } from "@earendil-works/pi-roam/v1/harness";
import * as PiPreferences from "@earendil-works/pi-roam/v1/preferences";
import * as ServerPreferences from "@earendil-works/pi-roam/v1/server/preferences";
import * as PiServer from "@earendil-works/pi-roam/v1/server/sessions";
import * as Sessions from "@earendil-works/pi-roam/v1/sessions";
import * as PiHarness from "@earendil-works/pi-roam/v1/worker/harness";
import { SessionRemoved } from "../pi.server.ts";
import { MyPreferences, Preferences } from "../pi.ts";
import * as Harness from "../pi.worker.ts";

test("names Pi's objects as Pi declares them", () => {
	assert.equal(MyPreferences.fingerprint, PiPreferences.MyPreferences.fingerprint);
	assert.equal(Preferences.name, ServerPreferences.Preferences.name);
});

test("names Pi's registries and entries as Pi does", () => {
	assert.equal(SessionRemoved.name, PiServer.SessionRemoved.name);
	assert.equal(Harness.SessionHarness.name, PiHarness.SessionHarness.name);
	assert.equal(Harness.SessionSettings.name, PiHarness.SessionSettings.name);
	const draft = inputDraft({ kind: "plugin", plugin: "a.b" as never, name: "x" }, "hi", []);
	assert.equal(draft.entry.kind, Harness.INPUT_ENTRY);
	assert.equal(Sessions.SessionWorkspace.name, "pi.sessions.session");
	assert.equal(Sessions.ReadAt.name, "pi.sessions.read-at");
});
