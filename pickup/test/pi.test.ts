// The parts of Pi named in `pi*.ts` against Pi's own, and the limits against Tenpi Limits': a declaration of another
// shape is refused when Pi runs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { CodingApp as PiCoding } from "@earendil-works/pi-roam/v1/coding";
import { HomeApp as PiHome } from "@earendil-works/pi-roam/v1/home";
import { OnboardingApp } from "@earendil-works/pi-roam/v1/onboarding";
import * as Providers from "@earendil-works/pi-roam/v1/providers";
import * as Sessions from "@earendil-works/pi-roam/v1/sessions";
import { Limits as TenpiLimits } from "../../limits/own.ts";
import { SessionLine as WordsLine, SessionTile as WordsTile } from "../../words/parts.ts";
import { Limits } from "../limits.ts";
import {
	CodingApp,
	HomeApp,
	ProviderModels,
	ReadAt,
	SessionDefaults,
	SessionModels,
	SessionSummary,
	SessionWorkspace,
	TourApp,
} from "../pi.ts";
import { AgentKind } from "../pi-agent.ts";
import { SessionLine, SessionTile } from "../words.ts";

/** Pi keeps this one to itself: read from beside the contract. */
const own = new URL("own.js", import.meta.resolve("@earendil-works/pi-roam/v1/providers"));

test("names Pi's parts as Pi declares them", async () => {
	assert.equal(AgentKind.contract.fingerprint, Sessions.AgentKind.contract.fingerprint);
	assert.equal(SessionDefaults.contract.fingerprint, Sessions.SessionDefaultsKind.contract.fingerprint);
	assert.equal(SessionModels.fingerprint, Providers.SessionModels.fingerprint);
	const { ModelProviderModels } = await import(own.href);
	assert.equal(ProviderModels.fingerprint, ModelProviderModels.fingerprint);
	assert.deepEqual([HomeApp, CodingApp, TourApp], [PiHome, PiCoding, OnboardingApp]);
});

test("names a session, its summary and its read mark as Pi does", () => {
	assert.equal(SessionWorkspace.name, Sessions.SessionWorkspace.name);
	assert.deepEqual(SessionSummary.fields, Sessions.SessionSummary.fields);
	assert.deepEqual(SessionSummary.schema, Sessions.SessionSummary.schema);
	assert.deepEqual([ReadAt.name, ReadAt.fallback], [Sessions.ReadAt.name, Sessions.ReadAt.fallback]);
});

test("names Tenpi Last Words' parts as that plugin does", () => {
	assert.deepEqual([nameOf(SessionTile), nameOf(SessionLine)], [nameOf(WordsTile), nameOf(WordsLine)]);
});
/** A component token's name, which the page finds its component by. */
const nameOf = (token: { readonly name: string }) => token.name;

test("reads the limits Tenpi Limits keeps", () => {
	assert.equal(Limits.fingerprint, TenpiLimits.fingerprint);
});
