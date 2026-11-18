# Loadout Builder — project rules

Static React + Vite app (no backend), deployed as the static-assets Worker `valorant-loadout` (Cloudflare Workers Builds) from `main`: every push to `main` goes live at https://valorant-loadout.pedrotoselli.com, the only public address (workers.dev and preview URLs are disabled in `wrangler.jsonc`).

## Every user-facing feature updates the guided tour

The tour (`src/tour/`) must always teach everything the app can do. When you add or change a feature:

1. Tag the element with `{...tourAttr('<name>')}` (from `src/tour/steps.ts`).
2. Add or update its step in `TOUR_STEPS` (`src/tour/steps.ts`), in the order a new player would discover it. Set `interact: true` when the step asks the user to click the highlight, and `openedBy` when the step lives inside a modal or drawer.
3. Write `tour.steps.<id>.title` / `.body` in all three dictionaries (`src/i18n/locales/pt-BR.ts`, `en-US.ts`, `es-ES.ts`).
4. Bump `TOUR_VERSION` so returning players see the help popover once more ("New in the tour").
5. Run the tour end to end in the browser (`npm run dev`, then click the "?" button).

## Other rules

- **UI text:** all of it goes through i18next (`t('…')`). `pt-BR.ts` is the source; `en-US` and `es-ES` are type-checked against it.
- **Untrusted data:** imported JSON, and anything else that comes from outside, goes through the sanitizers in `src/store/loadouts.tsx`. Never use `dangerouslySetInnerHTML`.
- **Third-party origins:** a new one must be added to the CSP in `public/_headers`, or the browser blocks it in production. Check with `npm run cf:preview`.
- **Dependencies:** pin exact versions, and run `npm audit` after changing them.
