// The plugin on the whole page in a browser, since what it changes is how Pi's own sidebar is laid out: the row's height,
// its press and its menu, a question's card, Pi's own look left alone, and the tiles' preference. The Threads plugin is
// not part of this repository, so its sidebar was tried by hand.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, Question, Request, withTicks } from "@earendil-works/pi-roam/v1";
import {
	agentAsks,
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

const folder = (name: string) => fileURLToPath(new URL(`../../${name}/`, import.meta.url));
const ROW = "li[data-coding-item-of=session] [data-coding-row]";
const WORDS = "li[data-coding-item-of=session] [data-tenpi-words]";
const TILE = "li[data-coding-item-of=session] [data-tenpi-tile]";

describe("a session in the sidebar", { skip: BROWSER_SKIP }, () => {
	let page: OpenedPage;
	let session: TestHarness;
	const says = async (question: string, answer: string) => {
		session.respond([fauxAssistantMessage([fauxText(answer)])]);
		await session.ask(question, context);
	};
	const shows = (text: string) =>
		page.browser.wait(`document.querySelector("${WORDS}")?.textContent === ${JSON.stringify(text)}`);
	/** The theme plugin's own sign on the page. */
	const wear = (tenpi: boolean) =>
		page.browser.evaluate(`document.documentElement.toggleAttribute("data-tenpi-theme", ${tenpi})`);
	const height = () =>
		page.browser.evaluate<number>(`document.querySelector("${ROW}").parentElement.getBoundingClientRect().height`);

	before(async () => {
		page = await openPage(
			{ plugins: [folder("words"), folder("pickup"), TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP },
			context,
		);
		session = await testHarness(page.server, { plugins: [folder("words")] }, context);
		await page.open("/?app=pi.coding.app");
		await page.browser.wait(`document.querySelector("${ROW}") !== null`);
	});
	after(async () => {
		try {
			await session?.close(context);
		} finally {
			await page?.close(context);
		}
	});

	it("is Pi's own in Pi's look, and on two lines of a fixed height in Tenpi's, before its words too", async () => {
		assert.equal(await page.browser.evaluate(`document.querySelector("${WORDS}, ${TILE}")`), null);
		const own = await height();
		await wear(true);
		await page.browser.wait(`document.querySelector("${TILE}") !== null`);
		const two = await height();
		assert.ok(two > own);
		await says("Is it ready?", "All tests pass. Shall I release it?");
		await shows("Shall I release it?");
		assert.equal(await height(), two);
		assert.equal(await page.browser.evaluate(`document.querySelector("${WORDS}").dataset.tone`), "asks");
		await wear(false);
		await page.browser.wait(`document.querySelector("${WORDS}, ${TILE}") === null`);
		assert.equal(await height(), own);
		await wear(true);
		await shows("Shall I release it?");
	});

	it("shows its words and its tile in Pick Up too", async () => {
		await page.open("/?app=tenpi.pickup.app");
		await page.browser.wait(
			`document.querySelector("[data-pickup-earlier] [data-tenpi-tile] ~ * [data-tone=asks]")?.textContent === "Shall I release it?"`,
		);
		await page.open("/?app=pi.coding.app");
		await wear(true);
		await shows("Shall I release it?");
	});

	it("shows a card's question over what is said, until it is answered", async () => {
		const request = await agentAsks(
			page.server.host,
			session.session,
			Question,
			{ input: { question: "Which color should it be?" }, why: "" },
			context,
		);
		await shows("Which color should it be?");
		const mine = await (await page.server.client(page.as, context)).get(Request, { request }, context);
		await withTicks(mine, "respond")?.answer({ answer: { text: "Green" } }, context);
		await page.browser.wait(`document.querySelector("${WORDS}")?.textContent !== "Which color should it be?"`);
	});

	it("keeps Pi's menu, and opens where its words are pressed", async () => {
		const { browser } = page;
		const row = await browser.box(WORDS);
		const point = { x: row.x + 12, y: row.y + row.height / 2 };
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
		await browser.click("li[data-coding-item-of=session] [data-coding-more]");
		await browser.wait(`document.querySelector("[role=menu] [role=menuitem]") !== null`);
		await browser.escape();
		await browser.wait(`document.querySelector("[role=menu], [data-base-ui-inert]") === null`);
		for (const type of ["mousePressed", "mouseReleased"])
			await browser.call("Input.dispatchMouseEvent", { type, ...point, button: "left", clickCount: 1 });
		await browser.wait(`document.querySelector("${ROW}[data-active]") !== null`);
	});

	it("has no tile once the person turns them off", async () => {
		const { browser } = page;
		await page.open("/?app=pi.coding.app&modal=pi.chrome.me/preferences");
		await browser.wait(`document.querySelector("[data-tenpi-tiles]") !== null`);
		await wear(true);
		await browser.wait(`document.querySelector("${TILE}") !== null`);
		await browser.click("[data-tenpi-tiles]");
		await browser.wait(`document.querySelector("${TILE}") === null && document.querySelector("${WORDS}") !== null`);
	});

	it("logs no error", async () => {
		await page.browser.leave();
		assert.deepEqual(page.browser.errors, []);
	});
});
