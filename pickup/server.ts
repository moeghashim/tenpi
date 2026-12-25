// The server's side: the mark may be set and the lists asked for. The screen itself is the page's.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveMarks, serveSelections } from "@earendil-works/pi-roam/v1/server";
import { PutAway, SELECTIONS } from "./own.ts";

export default defineFacet((host) => {
	serveMarks(host, [PutAway]);
	serveSelections(host, SELECTIONS);
});
