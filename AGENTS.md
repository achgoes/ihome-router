<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project map & iHome - Router conventions

- Read `MAPS.md` first before exploring or modifying code — it documents the full directory layout, active vs commented menus/features, custom logo assets in `public/`, SAML/i18n/theme customizations, and API boundaries.
- Keep replaced/disabled code commented out with `OLD:` rather than deleting it unless the user explicitly asks to remove it.
- Do not modify `providers`, `combos`, `usage`, `quota`, or `token-saver` menus unless requested.

