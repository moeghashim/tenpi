// The page's parts named in `pi.web.ts` against Pi's own: another name would leave Pi's bar in place, or no way to open
// a transcript.

import assert from "node:assert/strict";
import { test } from "node:test";
import { SubagentsBar as PiBar } from "@earendil-works/pi-roam/v1/web/subagents";
import * as Transcript from "@earendil-works/pi-roam/v1/web/transcript";
import { OpenConversationProvider, SubagentsBar, WorkingMark } from "../pi.web.ts";

test("names the page's parts as Pi does", () => {
	assert.equal(SubagentsBar.name, PiBar.name);
	assert.equal(WorkingMark.name, Transcript.WorkingMark.name);
	assert.equal(OpenConversationProvider, Transcript.OpenConversationProvider);
});
