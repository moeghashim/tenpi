import { defineFacet } from "@earendil-works/pi-roam/v1";
import { scrollPlugin } from "./plugin.ts";
import { missing } from "./steady.ts";
import "./steady.module.css";

const RELOADED = scrollPlugin.id("reloaded-2");

export default defineFacet(() => {
	// Turned on in a page already open: the head script only runs as a page loads, so it loads anew, once per tab. Pi
	// keeps what is written in the composer.
	try {
		if (!missing() || sessionStorage.getItem(RELOADED) !== null) return;
		sessionStorage.setItem(RELOADED, "1");
		location.reload();
	} catch {
		// No storage to remember it by: never risk loading over and over.
	}
});
