// Pi's own things at the side: the plan limits, the ways to models, settings and the tour, and where Pi starts.

import { Switch } from "@earendil-works/elanor-react";
import {
	DefaultApp,
	idOf,
	PluginInfo,
	type PluginName,
	type ViewId,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import {
	Apps,
	ErrorLine,
	useAction,
	useHeld,
	useMe,
	useMessages,
	useRegistry,
	useThing,
	useThings,
} from "@earendil-works/pi-roam/v1/web";
import { useId } from "react";
import { type Account, Limits, tightest, usedAt } from "./limits.ts";
import { HOME, type Places, TOUR } from "./links.ts";
import lists from "./lists.module.css";
import { messages } from "./messages.ts";
import { HomeApp, ProviderModels, SessionDefaults, TourApp } from "./pi.ts";
import { PickUpApp } from "./plugin.ts";
import styles from "./side.module.css";
import { ago, MINUTE, useNow } from "./use-now.ts";

type SideProps = {
	readonly pi: WorkspaceId;
	readonly places: Places;
	/** The model providers new sessions may use; none while not known. */
	readonly providers: readonly object[] | undefined;
};

export function Side({ pi, places, providers }: SideProps) {
	const { t } = useMessages(messages);
	const label = useId();
	const me = useMe();
	const owner = me?.kind === "person" && me.owner;
	const apps = useRegistry(Apps);
	return (
		<aside className={styles.side}>
			<PlanLimits />
			<section aria-labelledby={label} className={lists.part}>
				<div className={lists.label}>
					<h2 id={label}>{t("yourPi")}</h2>
				</div>
				<ul className={lists.list}>
					<Way
						href={HOME}
						name={t("models")}
						value={
							providers === undefined || providers.length === 0 ? undefined : t("providers", providers.length)
						}
					/>
					<Defaults pi={pi} places={places} />
					<Way href={places.settings} name={t("settings")} />
					{owner && apps?.byId.has(TourApp) === true ? <Way href={TOUR} name={t("tour")} /> : null}
					{owner ? <StartHere /> : null}
				</ul>
			</section>
		</aside>
	);
}

function Way({
	href,
	name,
	value,
}: {
	readonly href: string;
	readonly name: string;
	readonly value?: string | undefined;
}) {
	return (
		<li>
			<a className={lists.row} href={href}>
				<span className={`${lists.name} ${styles.way}`}>{name}</span>
				{value === undefined ? null : (
					<span className={`${lists.end} ${styles.value}`} title={value}>
						{value}
					</span>
				)}
			</a>
		</li>
	);
}

const DEFAULTS = ["defaults"] as const;
const MODELS = ["models"] as const;

/** What new sessions start with; nothing for someone who may not read it. */
function Defaults({ pi, places }: { readonly pi: WorkspaceId; readonly places: Places }) {
	const { t } = useMessages(messages);
	const listed = useThings(pi, { kind: SessionDefaults });
	const row = listed.kind === "ready" ? listed.rows.findLast(({ hidden }) => !hidden) : undefined;
	const thing = row === undefined ? undefined : idOf(SessionDefaults, row);
	const hold = useThing(SessionDefaults, pi, thing, DEFAULTS);
	const model = hold.kind === "ready" ? hold.held.data.defaults.model : null;
	// Pi stores the provider as text; it is a model provider's id.
	const provider = model?.provider as Parameters<typeof useHeld<typeof ProviderModels, typeof MODELS>>[1] extends
		| { readonly provider: infer P }
		| undefined
		? P | undefined
		: never;
	const models = useHeld(ProviderModels, provider === undefined ? undefined : { provider }, MODELS);
	if (thing === undefined || hold.kind !== "ready") return null;
	const name =
		models.kind === "ready"
			? models.held.data.models.rows.find((each) => each.model === model?.model)?.name
			: undefined;
	return (
		<Way
			href={places.defaults(thing)}
			name={t("newSessions")}
			value={model === null ? undefined : t("model", name ?? model.model, model.thinking)}
		/>
	);
}

const APP = ["app"] as const;

/** The Pi's start app, on or off for this screen: the Start app of an owner's Preferences, one press away. */
function StartHere() {
	const { t } = useMessages(messages);
	const hint = useId();
	const hold = useHeld(DefaultApp, {}, APP);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const action = useAction(held);
	const set = held?.can.set;
	if (held === undefined || set === undefined) return null;
	const choose = (app: ViewId) => void action.run((ctx) => set.setApp({ app }, ctx));
	return (
		<li>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the switch is the control */}
			<label className={`${lists.row} ${styles.start}`}>
				<span className={lists.name}>{t("startHere")}</span>
				<Switch.Root
					aria-describedby={hint}
					checked={held.data.app === PickUpApp}
					data-pickup-start=""
					disabled={action.pending}
					onCheckedChange={(on) => choose(on ? PickUpApp : HomeApp)}
				>
					<Switch.Thumb />
				</Switch.Root>
			</label>
			<p className={styles.hint} id={hint}>
				{t("startHereHint")}
			</p>
			<ErrorLine text={action.error} />
		</li>
	);
}

const ACCOUNTS = ["accounts"] as const;
const INFO = ["info"] as const;
const LIMITS_PLUGIN = { name: "tenpi.limits" as PluginName };
const BRAND = { anthropic: "Claude", "openai-codex": "Codex" } as const;
/** Older numbers say how old they are: they only move while an agent runs. */
const FRESH = 10 * MINUTE;
/** How long a limit runs, told by its label: when it starts again says it better here. */
const SPAN = / \(\d+h\)$/;

/** The limits Tenpi Limits keeps; nothing without that plugin, for someone it doesn't tell, or before the first. */
function PlanLimits() {
	const { t, locale } = useMessages(messages);
	const label = useId();
	const now = useNow(MINUTE);
	// Asked for only where that plugin is: a hold nobody serves would wait, and be reported.
	const plugin = useHeld(PluginInfo, LIMITS_PLUGIN, INFO);
	const there = plugin.kind === "ready" && plugin.held.data.info !== null;
	const hold = useHeld(Limits, there ? {} : undefined, ACCOUNTS);
	const accounts = hold.kind === "ready" ? hold.held.data.accounts : [];
	if (accounts.length === 0) return null;
	const oldest = Math.min(...accounts.map(({ at }) => at));
	const age = now - oldest > FRESH ? ago(oldest, now, locale) : undefined;
	const sorted = accounts.toSorted((a, b) => a.type.localeCompare(b.type) || a.provider.localeCompare(b.provider));
	return (
		<section aria-labelledby={label} className={lists.part} data-pickup-limits="">
			<div className={lists.label}>
				<h2 id={label}>{t("limits")}</h2>
				{age === undefined ? null : <span className={styles.age}>{t("limitsAge", age)}</span>}
			</div>
			<ul className={lists.list}>
				{sorted.map((account) => (
					<PlanLimit account={account} key={account.provider} now={now} />
				))}
			</ul>
		</section>
	);
}

function PlanLimit({ account, now }: { readonly account: Account; readonly now: number }) {
	const { t } = useMessages(messages);
	const limit = tightest(account.limits, now);
	if (limit === undefined) return null;
	const used = usedAt(limit, now);
	const minutes = limit.resetsAt === null ? 0 : Math.ceil((limit.resetsAt - now) / MINUTE);
	const left = minutes > 0 ? t("left", Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60) : null;
	return (
		<li className={styles.limit} data-tone={used >= 90 ? "danger" : used >= 70 ? "warning" : undefined}>
			<svg aria-hidden="true" className={styles.ring} viewBox="0 0 28 28">
				<circle cx={14} cy={14} r={12} />
				{used === 0 ? null : (
					<circle cx={14} cy={14} pathLength={100} r={12} strokeDasharray={`${Math.min(100, used)} 100`} />
				)}
			</svg>
			<span className={lists.two}>
				<span className={lists.name}>{BRAND[account.type]}</span>
				<span className={`${lists.about} ${styles.line}`}>
					{t("limitLine", limit.label.replace(SPAN, ""), left)}
				</span>
			</span>
			<span className={lists.end}>{t("used", used)}</span>
		</li>
	);
}
