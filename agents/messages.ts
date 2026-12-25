// The texts people read.

import { agentsPlugin } from "./plugin.ts";

const COUNTS = new Intl.ListFormat("en", { type: "unit" });

export const messages = agentsPlugin.messages({
	en: {
		tick: "Use",
		title: "Subagents",
		runningCount: (count: number) => `${count} running`,
		failedCount: (count: number) => `${count} failed`,
		allCount: (count: number) => String(count),
		summary: (title: string, counts: readonly string[]) => `${title}: ${COUNTS.format(counts)}`,
		filter: "Filter by name",
		noMatch: "No subagent with that name",
		failed: "Failed",
		running: "Running",
		done: "Done",
		archived: "Archived",
		noArchived: "No archived subagents",
		archiveAll: "Archive all",
		archive: "Archive",
		archiveOne: (name: string) => `Archive ${name}`,
		restore: "Restore",
		restoreOne: (name: string) => `Restore ${name}`,
		forked: "Forked from the main conversation",
		unavailable: "Not available",
		now: "now",

		// What it does now.
		starting: "Starting",
		thinking: "Thinking",
		working: "Working",
		compacting: "Making room in its memory",
		command: "Running a command",
		script: "Running a script",
		reading: "Reading files",
		editing: "Editing files",
		agents: "Working with other agents",
		using: (tool: string) => `Using ${tool}`,
		rounds: (count: number) => (count === 1 ? "1 round" : `${count} rounds`),

		// How it ended.
		finished: "Finished",
		stopped: "Stopped before it finished",
		signIn: "The model provider refused the sign-in",
		limit: "The model’s usage limit was reached",
		refused: "The model provider refused the request",
		overloaded: "The model provider was overloaded",
		unreachable: "The model provider could not be reached",
		tooLong: "The conversation was too long for the model",
		modelError: "The model provider returned an error",
		noModel: "Its model is not available",
		reset: "It was started over before it answered",
		faulted: "Something broke while it worked",
		orphaned: "Pi could not pick its work up again",
		interrupted: "Pi stopped while it was answering",
		nothing: "It had nothing to answer",
		turns: "It used all the steps it may take",
		unanswered: "It ended without an answer",

		// Its details.
		asked: "Asked",
		since: "Asked since",
		doing: "Now",
		result: "Result",
		why: "Why it failed",
		more: "Show more",
		less: "Show less",
		rest: "The rest is in the transcript.",
		model: "Model",
		withThinking: (name: string, thinking: string) => `${name} · ${thinking}`,
		runningFor: "Running for",
		took: "Took",
		folder: "Folder",
		open: "Open transcript",
		duration: (seconds: number) =>
			seconds < 60
				? `${seconds}s`
				: seconds < 3600
					? `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`
					: `${Math.floor(seconds / 3600)}h ${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}m`,
	},
});
