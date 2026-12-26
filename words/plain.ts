// A message written in Markdown as one plain line. After Mert Deveci's Beautiful Roam (MIT, see THIRD-PARTY-NOTICES.md).

import { LINE_MAX } from "./own.ts";

export type Plain = { readonly text: string; readonly asks: boolean };

const QUESTION = /[?？؟]["'”’»)\]]*$/u;

/**
 * `markdown` as one line: its beginning, or for an `answer` that ends in a question the question, since that is what
 * waits for the reader. An answer that is only code gives the code; `undefined` when nothing is left to read.
 */
export function plainLine(markdown: string, answer: boolean): Plain | undefined {
	const blocks = markdown
		.replace(/^[ \t]*(`{3,}|~{3,})[\s\S]*?(^[ \t]*\1[^\n]*$|$(?![\s\S]))/gm, "\n\n")
		.replace(/<!--[\s\S]*?-->/g, "")
		.split(/\n[ \t]*\n/)
		.map(plainBlock)
		.filter((block) => block !== "");
	const last = blocks.at(-1);
	if (last === undefined) {
		const code = shortened(markdown.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*$/gm, "").replace(/<!--[\s\S]*?-->/g, ""));
		return /[\p{L}\p{N}]/u.test(code) ? { text: code, asks: false } : undefined;
	}
	const question = answer && QUESTION.test(last) ? lastSentence(last) : undefined;
	return { text: shortened(question ?? joined(blocks)), asks: question !== undefined };
}

/** `text` on one line, cut to `max`, never inside a character. */
export function shortened(text: string, max = LINE_MAX): string {
	const line = text.replace(/\s+/g, " ").trim();
	if (line.length <= max) return line;
	const cut = line.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, "");
	return `${cut.trimEnd()}…`;
}

/** A block's words without its marks; a table and a rule have none. */
function plainBlock(block: string): string {
	const lines = block
		.split("\n")
		.filter((line) => !/^\s*\|/.test(line) && !/^\s*(([-*_]\s*){3,}|=+|-+)$/.test(line))
		.map((line) => ({
			item: /^\s*(#{1,6}|[-*+]|\d+[.)])\s/.test(line),
			text: line.replace(/^\s*((#{1,6}|>|[-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?|>)/, ""),
		}));
	// A paragraph may go over several lines; each item of a list and each heading is a thing of its own.
	const parts: string[] = [];
	for (const { item, text } of lines)
		if (item || parts.length === 0) parts.push(text);
		else parts.push(`${parts.pop()} ${text}`);
	return joined(parts.map(plainWords).filter((part) => part !== ""));
}

/** `line` without Markdown's marks. */
function plainWords(line: string): string {
	return line
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/<\/?[a-z][^>]*>/gi, "")
		.replace(/(\*\*|__|~~|`+)/g, "")
		.replace(/(^|[\s(])[*_](\S(?:.*?\S)?)[*_](?=[\s).,;:!?]|$)/g, "$1$2")
		.replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, "$1")
		.replace(/\s+/g, " ")
		.trim();
}

/** `parts` as one text, a dot between those that end without a stop of their own. */
function joined(parts: readonly string[]): string {
	return parts.reduce(
		(all, part) => (all === "" ? part : `${all}${/[\p{L}\p{N}]$/u.test(all) ? " · " : " "}${part}`),
		"",
	);
}

/** The last sentence of `block`. A dot inside a name (`oncall.md`) ends none. */
const lastSentence = (block: string) => block.split(/(?<=[.!?…。？؟]["'”’»)\]]*)\s+(?:· )?/u).at(-1) ?? block;
