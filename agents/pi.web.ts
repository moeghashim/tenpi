// Pi's page parts, named here for the reason `pi.ts` gives.

import type { SessionId } from "@earendil-works/pi-roam/v1";
import { namedContext, plugin } from "@earendil-works/pi-roam/v1/web";
import type { OpenConversation, WorkingMarkProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useContext } from "react";

const transcript = plugin("pi.transcript");

/** The subagents over the session's message box: what this plugin draws in place of Pi's. */
export const SubagentsBar = plugin("pi.subagents").component<{ readonly session: SessionId }>("bar");

/** The sign of a working agent. */
export const WorkingMark = transcript.component<WorkingMarkProps>("working-mark");

const OpenConversationContext = namedContext<OpenConversation | undefined>(
	transcript.id("open-conversation"),
	undefined,
);
export const OpenConversationProvider = OpenConversationContext.Provider;

/** Opens a subagent's conversation in a tab beside the chat; none where the host has no tabs. */
export const useOpenConversation = () => useContext(OpenConversationContext);
