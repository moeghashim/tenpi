// The free room in an app's top row, and the row itself on the real page as the Mac app shows it: a full page, since
// what is tested is how the page's parts stand to each other and to the app's controls. The page tests run in a
// Chromium, asked for with `PI_ROAM_BROWSER_TESTS=1`. The app is imitated as Beautiful Roam's tests do (MIT, Copyright
// (c) 2026 Mert Deveci).

import assert from "node:assert/strict";
import { after, before, describe, it, test } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import {
	BROWSER_SKIP,
	DESKTOP,
	type OpenedPage,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	type TestHarness,
	testHarness,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText } from "@earendil-works/pi-roam/v1/worker";
import { widestFree } from "../app-window.ts";

const row = { left: 320, right: 1200 };

test("takes the widest room the row's names leave, apart from them", () => {
	assert.deepEqual(widestFree(row, [], 16), row);
	assert.deepEqual(widestFree(row, [{ left: 1140, right: 1200 }], 16), { left: 320, right: 1124 });
	const name = { left: 320, right: 520 };
	assert.deepEqual(widestFree(row, [{ left: 1140, right: 1200 }, name], 16), { left: 536, right: 1124 });
});

test("a pane under the names alone has no room, one beside them all of its own", () => {
	assert.equal(widestFree({ left: 320, right: 500 }, [{ left: 320, right: 520 }], 16), undefined);
	assert.equal(widestFree({ left: 320, right: 65 }, [], 16), undefined);
	assert.deepEqual(widestFree({ left: 600, right: 900 }, [{ left: 320, right: 520 }], 16), { left: 600, right: 900 });
});

const THEME = fileURLToPath(new URL("../", import.meta.url));
const TAB = "[data-pane-tab]";
const SIDEBAR = "[data-coding-sidebar]";

/** Where the app's controls end, and how tall their row is. */
const CONTROLS = { width: 320, height: 52 };

/** The Mac app to its page: a channel, on which it answers the page's `hello` and says where its pointer is. */
const MAC_APP = `{
	let ask = 0;
	const give = (detail) => dispatchEvent(new CustomEvent("pi-host", { detail: { version: 1, ...detail } }));
	const answers = new Map();
	window.underPointer = (x, y) => new Promise((done) => {
		answers.set(++ask, done);
		give({ kind: "pointer", ask, at: { x, y } });
	});
	window.webkit = { messageHandlers: { piHost: { postMessage: (message) => {
		if (message.kind === "pointer") answers.get(message.ask)?.(message.control);
		if (message.kind !== "hello") return;
		const titlebarArea = { x: ${CONTROLS.width}, y: 0, width: innerWidth - ${CONTROLS.width + 8}, height: ${CONTROLS.height} };
		const insets = { top: 0, right: 0, bottom: 0, left: 0 };
		const values = { insets, titlebarArea, titlebarAreaInsetRight: 8, regions: [] };
		setTimeout(() => give({ kind: "hello", sequence: 1, capabilities: ["pointer"], values }));
	} } } };
}`;

describe("the Mac app's window", { skip: BROWSER_SKIP, timeout: 90_000 }, () => {
	let page: OpenedPage;
	let session: TestHarness;

	/** Chooses color theme `name` in the person's settings. */
	const wear = async (name: string) => {
		const { browser } = page;
		await page.open("/?app=pi.coding.app&modal=pi.chrome.me/preferences");
		const mark = (within: string, words: string, as: string) => `(() => {
			const found = [...document.querySelectorAll('${within}')].find((each) => ${words});
			found?.setAttribute("data-test", "${as}");
			return found !== undefined;
		})()`;
		await browser.wait(mark("button", `each.textContent.startsWith("Color theme")`, "row"));
		await browser.click("[data-test=row]");
		await browser.wait(mark('[role="option"], [role="menuitemradio"]', `each.textContent === "${name}"`, "choice"));
		await browser.click("[data-test=choice]");
	};
	const show = async () => {
		await page.open("/?app=pi.coding.app");
		await page.browser.click("[data-coding-row]");
		await page.browser.wait(`document.querySelector('${TAB}') !== null`);
	};
	const free = (x: number, y: number) =>
		page.browser.evaluate<boolean>(`underPointer(${x}, ${y}).then((is) => is === null)`);

	before(async () => {
		page = await openPage({ plugins: [THEME, TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP }, context);
		session = await testHarness(page.server, { plugins: [] }, context);
		session.respond([fauxAssistantMessage([fauxText("Done.")])]);
		await session.ask("Tidy the window", context);
		await page.browser.call("Page.addScriptToEvaluateOnNewDocument", { source: MAC_APP });
	});
	after(
		async () => {
			try {
				await session?.close(context);
			} finally {
				await page?.close(context);
			}
		},
		{ timeout: 20_000 },
	);

	for (const name of ["Tenpi", "Tenpi Soft"])
		describe(name, () => {
			before(async () => {
				await wear(name);
				await page.browser.wait(`document.documentElement.dataset.tenpiWindow === "row"`);
				await show();
				await page.browser.wait(`document.querySelector('[data-title-row="up"]') !== null`);
			});

			it("has the sidebar under the app's controls and the tabs beside them, on their line", async () => {
				const { browser } = page;
				const sidebar = await browser.box(SIDEBAR);
				const search = await browser.box("[data-command-menu-button]");
				const tab = await browser.box(TAB);
				assert.ok(sidebar.width >= CONTROLS.width, `the sidebar is ${sidebar.width}px wide`);
				assert.ok(search.y >= CONTROLS.height, `Search is ${search.y}px down`);
				assert.ok(tab.x >= CONTROLS.width, `the tabs start ${tab.x}px in`);
				assert.ok(Math.abs(tab.y + tab.height / 2 - CONTROLS.height / 2) <= 1, "the tab's middle is the controls'");
			});

			it("drags the window from the row's free parts, never from a tab, a button or the account", async () => {
				const { browser } = page;
				const at = async (selector: string) => {
					const { x, y, width, height } = await browser.box(selector);
					return free(x + width / 2, y + height / 2);
				};
				assert.equal(await free(DESKTOP.width / 2, CONTROLS.height / 2), true);
				for (const control of [TAB, "[data-pane-group-end] button", "[data-account]"])
					assert.equal(await at(control), false, control);
			});

			it("keeps the name, the tabs and the account apart with the sidebar put away", async () => {
				const { browser } = page;
				await browser.click("[data-coding-rail-collapse]");
				await browser.wait(`document.querySelector("[data-tenpi-title]") !== null`);
				await browser.wait(`document.querySelector('[data-title-row="up"]') !== null`);
				const [title, tab, plus, account] = [
					await browser.box("[data-tenpi-title]"),
					await browser.box(TAB),
					await browser.box("[data-pane-group-end] button"),
					await browser.box("[data-account]"),
				];
				assert.ok(title.x >= CONTROLS.width, `the name starts ${title.x}px in`);
				assert.ok(tab.x >= title.x + title.width, "the tabs come after the name");
				assert.ok(plus.x + plus.width <= account.x, "the account comes after the tabs");
				await browser.click("[data-tenpi-title]");
				await browser.wait(`document.activeElement?.matches("[data-tenpi-title-field]") === true`);
				assert.equal(await free(title.x + 4, title.y + title.height / 2), false, "the name's field");
				await browser.escape();
				await browser.click("[data-coding-rail-collapse]");
				await browser.wait(`document.querySelector("${SIDEBAR}[data-collapsed]") === null`);
			});
		});

	it("leaves Pi's own look its bar", async () => {
		const { browser } = page;
		await wear("Pi");
		await browser.wait(`document.documentElement.dataset.tenpiWindow === undefined`);
		await show();
		const tab = await browser.box(TAB);
		assert.ok(tab.y >= CONTROLS.height, `the tabs stand ${tab.y}px down`);
		assert.equal(await browser.evaluate(`document.querySelector("[data-title-row]") === null`), true);
	});

	it("logs no error", async () => {
		await page.browser.leave();
		assert.deepEqual(page.browser.errors, []);
	});
});
