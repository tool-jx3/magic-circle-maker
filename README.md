# Magic circle Maker

A local-first, dependency-free magic-circle and signature motion editor built with vanilla JavaScript and Canvas 2D.

- Korean and Traditional Chinese interface with a live language switcher
- Rotational symmetry and optional alternating mirror copies
- Grid, center, radial and angular snapping
- Bézier control-point editing and shape tools
- Built-in Elder/Younger Futhark and Futhorc rune palettes with Latin transliteration
- Stroke, fill, shadow, glow and blend styling
- Per-element animation settings and editable timeline
- PNG, static WebP, GIF, APNG and animated WebP export
- Editable `.arcana.json` project save/load
- No build step, upload server or external CDN

Open `index.html` directly in a modern browser.

Run `npm test` for the dependency-free smoke checks, or `npm run serve` to preview at `http://localhost:8080` when Python is installed.

The UI language is picked from the browser on first run and can be changed at any time from the switcher in the top bar. Adding a language means adding one dictionary to `i18n.js` — no changes to `index.html` or `app.js`.

For the complete manuals, see [README_ZHTW.md](README_ZHTW.md) (Traditional Chinese) and [README_KO.md](README_KO.md) (Korean).

## License

MIT. See [LICENSE](LICENSE).
