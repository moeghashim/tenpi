// A session's tile: a shape of dots in a color of its own, both made from its id, so a session is found by sight in a
// long list and looks the same on every device. After Mert Deveci's faces in Beautiful Roam
// (MIT, see THIRD-PARTY-NOTICES.md), smaller.

import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { type CSSProperties, memo, type ReactNode, useMemo } from "react";
import { messages } from "./messages.ts";
import styles from "./tile.module.css";
import { type Dot, tileOf } from "./tile-of.ts";
import { useTiles } from "./tiles.tsx";

/** A dot's light at work goes out from the middle: how far each column is from it. */
const WAVES = [[2], [1, 3], [0, 4]] as const;

export type TileProps = {
	/** The session's id. */
	readonly id: string;
	/** Its agent works: the tile's light moves. */
	readonly working?: boolean;
	readonly className?: string | undefined;
	/** Drawn in its place where the person has the tiles off. */
	readonly children?: ReactNode;
};

/** Decorative, but for a working one: the name beside it says which session it is. */
export const Tile = memo(function Tile({ id, working = false, className, children }: TileProps) {
	const { t } = useMessages(messages);
	const on = useTiles();
	const { hue, dots } = useMemo(() => tileOf(id), [id]);
	if (!on) return children;
	const box = {
		className: `${styles.tile} ${className ?? ""}`,
		"data-tenpi-tile": "",
		style: { "--tile-hue": hue } as CSSProperties,
	};
	if (!working)
		return (
			<span aria-hidden="true" {...box}>
				<Shape dots={dots} />
			</span>
		);
	// Each wave a layer of its own: only its opacity moves, which the browser does without painting again.
	return (
		<span aria-label={t("working")} role="img" {...box} data-working="">
			{WAVES.map((columns) => (
				<Shape dots={dots.filter(([column]) => (columns as readonly number[]).includes(column))} key={columns[0]} />
			))}
		</span>
	);
});

function Shape({ dots }: { readonly dots: readonly Dot[] }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 28 28">
			<path d={dots.map(([column, row]) => `M${6 + column * 4} ${6 + row * 4}h0`).join("")} />
		</svg>
	);
}
