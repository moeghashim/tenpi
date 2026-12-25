// The page's side: the rings, held for the page's life rather than drawn as a section of the rail, so they stand at the
// sidebar's foot whatever the rail shows (the Threads plugin draws no sections on its first tab).

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { pageHold } from "@earendil-works/pi-roam/v1/web";
import { Rings } from "./rings.tsx";

export default defineFacet((_host, self) => {
	pageHold(self, Rings);
});
