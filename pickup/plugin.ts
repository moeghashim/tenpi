// The maker of the plugin's names. It imports nothing of the plugin's, so every file may import it.

import { plugin } from "@earendil-works/pi-roam/v1";

export const pickupPlugin = plugin("tenpi.pickup");

/** The app: the screen itself, an app beside Pi's Home. */
export const PickUpApp = pickupPlugin.app("app");
