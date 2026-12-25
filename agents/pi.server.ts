// Pi's server parts, named here for the reason `pi.ts` gives.

import { plugin } from "@earendil-works/pi-roam/v1";
import type * as Sessions from "@earendil-works/pi-roam/v1/server/sessions";

/** What runs when a session is removed for good. */
export const SessionRemoved: typeof Sessions.SessionRemoved = plugin("pi.sessions").registry("removed", { version: 1 });
