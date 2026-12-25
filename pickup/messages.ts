// The texts people read.

import { pickupPlugin } from "./plugin.ts";

/** Up to ten in words, as a sentence starts; more in figures. */
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const counted = (count: number, more: boolean) => (more ? `${count}+` : (WORDS[count] ?? String(count)));

export const messages = pickupPlugin.messages({
	en: {
		app: "Pick Up",
		tick: "Use",
		morning: (name: string) => `Good morning, ${name}`,
		afternoon: (name: string) => `Good afternoon, ${name}`,
		evening: (name: string) => `Good evening, ${name}`,
		night: (name: string) => `Up late, ${name}`,
		waits: (count: number, more: boolean) =>
			count === 0
				? "Nothing waits for you."
				: `${counted(count, more)} ${count === 1 && !more ? "thing waits" : "things wait"} for you.`,
		agents: (count: number, more: boolean) =>
			`${counted(count, more)} ${count === 1 && !more ? "session is" : "sessions are"} working.`,
		newSession: "New session",
		waiting: "Waiting for you",
		position: (at: number, count: number, more: boolean) => `${at} of ${count}${more ? "+" : ""}`,
		goTo: (kind: string, name: string) => `${kind}: ${name}`,
		ask: "Asks you",
		answer: "New answer",
		failed: "Failed",
		ago: (time: string) => `${time} ago`,
		justNow: "just now",
		noProject: "No project",
		doAnswer: "Answer",
		doRead: "Read the answer",
		doLook: "See what happened",
		next: "Next",
		dismiss: "Dismiss",
		dismissHint: "Put away until this session has something new",
		caughtUp: "All caught up",
		caughtUpText: "What finishes next shows up here.",
		empty: "Nothing here yet",
		emptyText: "Start a session. Its answers and questions show up here.",
		noModel: "Connect a model first",
		noModelText: "Pi’s agents need one to work. Pi’s Home takes you through it.",
		openHome: "Open Pi’s Home",
		working: "Working now",
		thinking: "Thinking",
		tools: (names: string) => `Running ${names}`,
		compacting: "Making room in its memory",
		busy: "Working",
		elapsed: (hours: number, minutes: number, seconds: number) =>
			hours > 0
				? `${hours}h ${minutes}m`
				: minutes > 0
					? `${minutes}m ${String(seconds).padStart(2, "0")}s`
					: `${seconds}s`,
		earlier: "Earlier",
		more: "Show more",
		all: "All sessions",
		limits: "Plan limits",
		used: (percent: number) => `${percent}%`,
		limitLine: (label: string, left: string | null) => (left === null ? label : `${label} · resets in ${left}`),
		limitsAge: (time: string) => `as of ${time} ago`,
		left: (days: number, hours: number, minutes: number) =>
			days > 0
				? hours > 0
					? `${days}d\u00a0${hours}h`
					: `${days}d`
				: hours > 0
					? minutes > 0
						? `${hours}h\u00a0${minutes}m`
						: `${hours}h`
					: `${minutes}m`,
		yourPi: "Your Pi",
		models: "Models",
		providers: (count: number) => (count === 1 ? "1 provider" : `${count} providers`),
		newSessions: "New sessions",
		model: (name: string, thinking: string) => `${name} · ${thinking}`,
		settings: "Settings",
		tour: "Show me around",
		startHere: "Start Pi here",
		startHereHint: "For everyone on this Pi. Off, it starts with Pi’s Home.",
		guest: "This screen shows the whole Pi, and only some of its places are shared with you.",
	},
});
