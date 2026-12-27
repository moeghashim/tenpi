# Tenpi

Two themes for Pi Roam beside its own: **Tenpi**, compact and quiet, and **Tenpi Soft**, a rounded panel on a soft frame,
each in light and dark. Choose one in your settings, Preferences, Appearance, **Color theme**; Pi's own stays the default.

The theme puts an attribute on `<html>` (`data-tenpi-theme`, `data-soft-theme`) that the stylesheets follow. They set
Pi's design tokens and place Pi's own parts by their data attributes; Pi's icons are redrawn by the shape each one draws
(`icons.ts`). Leaving the theme puts everything back.

In the Mac and Windows apps the page also shares the window's top row with the app's own controls (`app-window.ts`,
`app-window.module.css`). Where they end is the app's to say (`--titlebar-area-*`, from Pi's host bridge). A browser tab
has no such controls and stays as it is.
