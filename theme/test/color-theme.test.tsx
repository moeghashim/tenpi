// The color theme on page stand-ins: Pi's colors by default, Tenpi's while chosen.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { waitFor } from "@testing-library/dom";
import { ColorTheme } from "../preferences.ts";
import { ATTRIBUTES } from "../remembered.ts";
import { ColorThemeHold } from "../theme.tsx";
import web from "../web.tsx";

let page: PageStandIns;
beforeEach(async () => {
	page = await pageStandIns(
		{
			tree: { workspace: ids.workspace("pi"), kind: ids.kind("pi.things.pi"), name: "Root", things: [] },
			serve: [],
			builtIns: ["things", "preferences"],
			facets: [{ name: "tenpi", facet: web }],
			address: "/",
		},
		context,
	);
});
afterEach(() => page.close(context));

it("leaves Pi's colors by default", () => {
	page.render(<ColorThemeHold />);
	assert.equal(document.documentElement.hasAttribute(ATTRIBUTES.tenpi), false);
});

it("draws Tenpi's colors once chosen, keeps the chosen light or dark, and goes back to Pi's", async () => {
	const root = document.documentElement;
	root.setAttribute("data-color-scheme", "dark");
	page.render(<ColorThemeHold />);
	page.behavior.setPreference(ColorTheme, "tenpi");
	await waitFor(() => assert.equal(root.hasAttribute(ATTRIBUTES.tenpi), true));
	assert.equal(root.getAttribute("data-color-scheme"), "dark");
	page.behavior.setPreference(ColorTheme, "pi");
	await waitFor(() => assert.equal(root.hasAttribute(ATTRIBUTES.tenpi), false));
	assert.equal(root.getAttribute("data-color-scheme"), "dark");
});

it("goes from Tenpi to Soft with one theme's attribute at a time", async () => {
	const root = document.documentElement;
	page.render(<ColorThemeHold />);
	page.behavior.setPreference(ColorTheme, "tenpi");
	await waitFor(() => assert.equal(root.hasAttribute(ATTRIBUTES.tenpi), true));
	page.behavior.setPreference(ColorTheme, "soft");
	await waitFor(() => assert.equal(root.hasAttribute(ATTRIBUTES.soft), true));
	assert.equal(root.hasAttribute(ATTRIBUTES.tenpi), false);
});
