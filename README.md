# Tenpi

Two themes for [Pi Roam](https://pi.dev/roam), each in light and dark, with a layout of their own:

- **Tenpi**: compact and quiet, with small type, thin lines and a card for the message box.
- **Tenpi Soft**: a rounded panel floating on a soft frame, with pill tabs and a one-row message box.

| | Light | Dark |
| --- | --- | --- |
| **Tenpi** | ![Tenpi, light](screenshots/tenpi-light.png) | ![Tenpi, dark](screenshots/tenpi-dark.png) |
| **Tenpi Soft** | ![Tenpi Soft, light](screenshots/soft-light.png) | ![Tenpi Soft, dark](screenshots/soft-dark.png) |

Beside them comes **Tenpi Limits**: a ring at the sidebar's foot for each Claude and Codex subscription you use in Pi, with
how much of it is used and when it starts again. It is a plugin of its own, so you can turn it off and keep the themes.

**Tenpi Steady Scroll** keeps your place as you scroll up a long chat in the Mac app and Safari 27, where Pi can jump to
the start ([scroll/README.md](scroll/README.md)).

**Tenpi Pick Up** is a start screen beside Pi's Home. It opens on what waits for you, one card at a time: questions, new
answers and failures. Below are the agents at work and your earlier sessions. Open it with ⌘K, **Switch app**, and turn on
**Start Pi here** to start with it. It works with every theme ([pickup/README.md](pickup/README.md)).

**Tenpi Last Words** shows under each session's name in the sidebar what was said last there, and a small colored tile to
find it by ([words/README.md](words/README.md)).

**Tenpi Agents** shows, over the message box, what each subagent was asked, what it does now and what came of it
([agents/README.md](agents/README.md)).

## Install

In Pi, open Settings, Plugins, **Add plugin**, and paste:

```text
https://github.com/moeghashim/tenpi
```

Or in a terminal: `pi-roam plugin install git:github.com/moeghashim/tenpi`.

Then open your settings, Preferences, Appearance, and set **Color theme** to Tenpi or Tenpi Soft. The Theme row beside it
still chooses System, Light or Dark. Set Color theme back to Pi for Pi's own look, which stays the default.

## What else changes

With either theme on:

- The type is IBM Plex, with a code font and an Arabic of its own.
- Pi's icons are thin outlines.
- Subagents show as a small card, each with a robot in the color of its state.
- A question from an agent is a card with rows to press; a file you sent is its icon and name.
- The agent's steps show as cards. A click opens them, and scrolling over one moves the chat.
- A picture shows itself in the message box, and under your message once sent.
- In the Mac app the window has no bar of its own: its buttons stand on the sidebar's top and the tabs beside them.
- With the sidebar put away, press the session's name at the window's top to rename it.
- A click anywhere in the message box puts the cursor in it.
- Menus are wider, with roomier rows.

## The rings

A ring fills with the use of your tightest limit, amber from 70% and red from 90%; point at it for all of them. The
numbers come while an agent runs, at most every three minutes. The request goes only to the account's own provider,
through addresses neither one documents, so a change of theirs can stop the rings. API keys have no such limits and show
no ring. More in [limits/README.md](limits/README.md).

## Credit

The last words in the sidebar, the sessions' tiles, the way both fit into Pi's rows and the Mac app's window without a
bar of its own come from
[Beautiful Roam](https://github.com/mertdeveci5/beautifulroam) by [Mert Deveci](https://github.com/mertdeveci5).

The rings, the way the icons are redrawn and the way around a Pi builder bug come from
[i-need-to-pi](https://github.com/Mayhopar/i-need-to-pi) by [Oleg Mayhopar](https://github.com/Mayhopar). The icons are
[Lucide](https://lucide.dev)'s. Their licenses are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

The sidebar in the screenshots, with its Threads and Projects tabs, is
[Threads](https://github.com/dbachelder/pi-roam-threads) by [Dan Bachelder](https://github.com/dbachelder). It is a
plugin of its own and not part of this one; Tenpi is styled to fit it. To get it:

```sh
pi-roam plugin install git:github.com/dbachelder/pi-roam-threads
```

## How it works

The chosen theme puts an attribute on `<html>` (`data-tenpi-theme` or `data-soft-theme`) that the stylesheets follow. A
head script puts it there before the first paint. The stylesheets set Pi's design tokens and place Pi's own parts by
their data attributes; choosing Pi again puts everything back. A Pi update that renames an attribute can undo a part of the
layout; the colors and type stay.

| Files | What |
| --- | --- |
| `theme/theme*`, `design*`, `window*` | Tenpi: colors, type and shapes, the top of the window |
| `theme/soft*` | Tenpi Soft: colors and type, the layout |
| `theme/app-window*` | The top of the window in the Mac and Windows apps |
| `theme/activity*`, `composer-press*`, `details*`, `menus*`, `thumbnails*` | What both share |
| `theme/fonts*`, `subagents*`, `robot.svg` | The fonts; the subagents' list |
| `theme/icons.ts`, `redraw-icons.ts` | The icons, by the shape Pi draws |
| `theme/pi.ts`, `pi.web.ts` | Pi's own parts, by their names |
| `limits/` | The rings |
| `pickup/` | The start screen |
| `scroll/` | Steady scrolling |
| `agents/` | The subagents in detail |
| `words/` | The last words and the tiles |

`pi.ts` names Pi's parts instead of importing them, because Pi's builder refuses the imports ("outside the plugin's
root") on a Mac where the app starts from `Application Support/Pi` and the folder on disk is `Application Support/pi`.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
```

## License

[MIT](LICENSE). The parts from others keep their own licenses, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
