# Agent conventions

Jellikan is a CSS theme for Jellyfin 12.4+ (Modern layout). Read
`docs/ARCHITECTURE.md` before you change the structure.

- Build and check with `npm test`. Deploy with `npm run deploy`.
- Change the look through tokens (`src/tokens.css`) and the `--jf-*` bridge
  (`src/bridge.css`) first. Write a selector only when no variable does the job.
- Selector order of preference: `--jf-*` variable, `.Mui*` class, `id`,
  attribute (`href`, `aria-*`, `data-*`), then `:has()`.
- Never use generated class names (`.css-1a2b3c`). Never style the bare `*`.
- No `@layer`. Jellyfin's CSS has no layers, so layered rules lose.
- Keep `!important` inside the budget in `tests/theme.test.mjs`.
- Do not edit `vendor/`. Replace vendored rules with a module in `src/`.
- Each file in `src/plugins/` names the plugin version it was tested with.
- Server-specific rules go in `local/` (not in git), never in `src/`.
- Spatial motion must respect `prefers-reduced-motion`.
