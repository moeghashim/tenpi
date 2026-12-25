// A subagent's state in words: its group, what it does now, why it failed, and a result's first sentence.

import { type MessageData, NO_TIME } from "@earendil-works/pi-roam/v1";
import type { ValueOf } from "@earendil-works/pi-roam/v1/web";
import { messages } from "./messages.ts";
import type { AgentKind } from "./pi-agent.ts";

const { message } = messages;

export type Agent = ValueOf<(typeof AgentKind)["contract"], "subagents">["rows"][number];
type Run = Agent["run"];
type Step = NonNullable<Extract<Run, { readonly kind: "busy" }>["work"]>["step"];

/** In the order the list shows them. */
export const GROUPS = ["failed", "running", "done"] as const;
export type Group = (typeof GROUPS)[number];

/** An idle one never heard of has yet to start. */
export function groupOf({ run, lastActivityAt }: Pick<Agent, "run" | "lastActivityAt">): Group {
	if (run.kind === "failed") return "failed";
	return run.kind === "busy" || (run.kind === "idle" && lastActivityAt === NO_TIME) ? "running" : "done";
}

const TOOLS: Readonly<Record<string, "command" | "script" | "reading" | "editing">> = {
	bash: "command",
	powershell: "command",
	codemode: "script",
	read: "reading",
	edit: "editing",
	write: "editing",
};

/** What the agent does in `step`; none while it starts. */
export function doing(step: Step | undefined): MessageData {
	if (step === undefined) return message("starting");
	if (step.kind !== "tools") return message(step.kind);
	const [name = ""] = step.names;
	if (Object.hasOwn(TOOLS, name)) return message(TOOLS[name] ?? "working");
	if (name.startsWith("pi__subagents__")) return message("agents");
	// `mcp__github__list_issues`: its last part, spaced.
	const words = name.split("__").at(-1)?.replace(/[_-]+/g, " ").trim();
	return words ? message("using", words) : message("working");
}

const REASONS = {
	no_model: "noModel",
	reset: "reset",
	faulted: "faulted",
	orphaned: "orphaned",
	interrupted: "interrupted",
	restart_limit: "interrupted",
	nothing_to_answer: "nothing",
	turn_limit: "turns",
} as const;

/** What providers' errors say, the surest signs first. */
const ERRORS = [
	["tooLong", /context.?(length|window)|too many tokens|prompt is too long|maximum context/i],
	["limit", /\b429\b|rate.?limit|usage limit|quota|insufficient.?(funds|credit)|billing/i],
	["signIn", /\b40[13]\b|unauthori[sz]ed|forbidden|invalid.{0,12}(api.?)?key|authenticat|sign.?in/i],
	["refused", /provider refused/i],
	["overloaded", /\b(503|529)\b|overloaded/i],
	["unreachable", /fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|network|socket|connection|timed? ?out/i],
] as const;

/** Why a run failed, never by its code alone. */
export function whyFailed(reason: string, detail: string | undefined): MessageData {
	if (reason === "model_error")
		return message(ERRORS.find(([, signs]) => detail !== undefined && signs.test(detail))?.[0] ?? "modelError");
	return message(Object.hasOwn(REASONS, reason) ? REASONS[reason as keyof typeof REASONS] : ("unanswered" as const));
}

/** The first sentence of `markdown` a person would read, without its marks: a heading or a table only for want of one. */
export function firstSentence(markdown: string): string | undefined {
	const text = markdown.replace(/^(`{3,}|~{3,})[\s\S]*?(^\1|$(?![\s\S]))/gm, "").replace(/<!--[\s\S]*?-->/g, "");
	const lines = text.split("\n").map((line) => line.trim());
	const isHeading = (line: string, at: number) => /^#{1,6}\s/.test(line) || /^(=+|-{2,})$/.test(lines[at + 1] ?? "");
	const usable = lines.filter((line) => /[\p{L}\p{N}]/u.test(line) && !line.startsWith("|"));
	const words = lines.filter((line, at) => usable.includes(line) && !isHeading(line, at));
	const said = plain((words[0] ?? usable[0] ?? "").replace(/^(#{1,6}|>|[-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, ""));
	if (said === "") return undefined;
	// A stop inside a name or a number ("theme.css", "1.4") ends nothing.
	const end = said.search(/[.!?…؟。](?=\s+\p{Lu}|\s+[^\p{Ll}\s]|\s*$)/u);
	return end < 0 ? said : said.slice(0, end + 1);
}

/** `line` without Markdown's marks. */
function plain(line: string): string {
	return line
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/<\/?[a-z][^>]*>/gi, "")
		.replace(/`+([^`]*)`+/g, "$1")
		.replace(/(\*\*|__|~~)(.+?)\1/g, "$2")
		.replace(/(^|[\s(])[*_]([^*_]+)[*_](?=$|[\s).,;:!?])/g, "$1$2")
		.replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, "$1")
		.trim();
}
