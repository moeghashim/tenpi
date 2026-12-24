# Tenpi

Two themes for [Pi Roam](https://pi.dev/roam), each in light and dark, with a layout of their own:

- **Tenpi**: compact and quiet, with small type, thin lines and a card for the message box.
- **Tenpi Soft**: a rounded panel floating on a soft frame, with pill tabs and a one-row message box.

| | Light | Dark |
| --- | --- | --- |
| **Tenpi** | ![Tenpi, light](screenshots/tenpi-light.png) | ![Tenpi, dark](screenshots/tenpi-dark.png) |
| **Tenpi Soft** | ![Tenpi Soft, light](screenshots/soft-light.png) | ![Tenpi Soft, dark](screenshots/soft-dark.png) |

## Install

```sh
pi-roam plugin install git:github.com/moeghashim/tenpi
```

Then open your settings, Preferences, Appearance, and set **Color theme** to Tenpi or Tenpi Soft. The Theme row beside it
still chooses System, Light or Dark. Set Color theme back to Pi for Pi's own look, which stays the default.

## What else changes

With either theme on:

- The agent's steps show as cards. A click opens them, and scrolling over one moves the chat.
- A picture you attach shows itself in the message box.
- A click anywhere in the message box puts the cursor in it.
- Menus are wider, with roomier rows.

## Credit

The sidebar in the screenshots, with its Threads and Projects tabs, is
[Threads](https://github.com/dbachelder/pi-roam-threads) by [Dan Bachelder](https://github.com/dbachelder). It is a
plugin of its own and not part of this one; Tenpi is styled to fit it. To get it:

```sh
pi-roam plugin install git:github.com/dbachelder/pi-roam-threads
```

## How it works

The chosen theme puts an attribute on `<html>` (`data-tenpi-theme` or `data-soft-theme`) that the stylesheets follow. A
head script puts it there before the first paint. The stylesheets set Pi's design tokens and place Pi's own parts by
their data attributes, so nothing of Pi's is replaced. A Pi update that renames an attribute can undo a part of the
layout; the colors and type stay.

| Files | What |
| --- | --- |
| `theme.module.css`, `design.module.css`, `window.module.css` | Tenpi: colors, type and shapes, the top of the window |
| `soft.module.css`, `soft-layout.module.css` | Tenpi Soft: colors and type, the layout |
| `activity*`, `composer-press*`, `menus*`, `thumbnails*` | What both share |
| `pi-preferences/` | Unchanged copies of Pi Roam's preferences contract (MIT, `pi-preferences/LICENSE`) |

The copies in `pi-preferences/` are there because Pi's builder refuses the originals ("outside the plugin's root") on a
Mac where the app starts from `Application Support/Pi` and the folder on disk is `Application Support/pi`.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm run test:page
```
