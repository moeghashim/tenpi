// Keeps the reader's place in WebKit. Safari 27 (the Mac app's too) says it has scroll anchoring, so Pi leaves it to the
// browser to keep the reader's row as earlier messages arrive above. In chats with long runs of steps it doesn't: each
// page that arrives leaves the reader near the top, which asks for the next one, to the chat's start. Pi has a way of its
// own for browsers without anchoring, chosen by `CSS.supports("overflow-anchor", "auto")` as its list loads: the head
// script answers that one question with no, in WebKit only. A page takes it up, and leaves it, when it loads.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { HEAD_SCRIPT } from "./steady.ts";

export default defineFacet((_host, self) => {
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
});
