# RoleLM growth pilot

Run from openchar using Node 24.

- `node scripts/rolelm-ideas.mjs --test` checks page coverage and ranking fixtures.
- `node scripts/rolelm-ideas.mjs` rebuilds the keyword inventory and one brief per URL offline. Blank metrics are unknown. Scores weight log volume by difficulty and editorial intent and format assumptions. Variants are never summed.
- `node scripts/rolelm-ideas.mjs --live` with DATAFORSEO_AUTH set requests US English Google keyword overviews. Preserve dataforseo-cache.json between runs. Run one process at a time. Each batch reserves 15 cents of a local $5 allowance before submission. This is an estimate, not a provider-side limit. Review pricing before retrying. No automated related-keyword expansion is billed.
- `node_modules/.bin/next build --webpack && node scripts/check-library.mjs` validates the generated public library. Set NEXT_PUBLIC_SITE_URL and NEXTAUTH_URL to the intended origin before building for production.

## Launch checks

Review new character copy, portraits, privacy disclosure and search intent before publishing. Walk through a logged-out choice, Google callback, first streamed message and return to an existing ordinary chat against staging. Check credit changes only on live generation. Confirm ads stay off without consent. Keep GRAVITY_PRODUCTION false until a test impression and disclosure review pass.

Collect structured rolelm logs in a retained sink before the pilot. Search attribution is referrer-based. Client visitor IDs measure browsers, not accounts. first_reply is the first successful reply in a browser tab. Sign-ins and credit grants are separate server events. Reconcile actual sales with Stripe and earnings with Gravity. Set ROLELM_RATE_MODEL to gpt-4o-mini and ROLELM_INPUT_USD_M and ROLELM_OUTPUT_USD_M to current contracted per-million token rates to populate estimatedUsd in GenerationRun.usageJson. Missing rates produce null.

After 30 days compare indexed URLs, search visits, choices, completed signups, messages per active user, seven-day return rate and earnings less model costs. Check the original pilot targets of 15% interaction, 5% signup, ten messages per active user, 15% retention and positive contribution before expanding. Do not assume an impression generated revenue.
