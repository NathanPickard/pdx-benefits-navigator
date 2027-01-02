# PDX Benefits Navigator — Project Context

An AI navigator for Portland residents to discover federal, Oregon, Multnomah County, and City of Portland benefit programs they qualify for. The differentiator is **breadth**: federal-only tools miss the local layer (Renter Relocation, PCEF, SUN, Water Bureau Discount) where most of the dollar gap lives.

Built for the 2026 AI Portland Build Challenge. The hackathon submission is frozen at the `v1.0-hackathon` git tag and at the `pdx-benefits-navigator-hackathon.vercel.app` Vercel alias; ongoing development continues on `main` and the `pdx-benefits-navigator.vercel.app` alias.

## Architecture

Before editing code, read `ARCHITECTURE.md`: request flow, browser-state keys, data pipeline, invariants, and which files to touch for common changes.

Use the domain terms in `CONTEXT.md` (match, estimate, unestimated match, official range, likely range) in code, comments, and UI copy. Recorded decisions live in `adr/`.

**Bring-your-own-key, browser-side.** Personalized eligibility analyses are streamed directly from the user's browser to Anthropic with a key they paste into the UI. The app server never sees the key or the intake answers. The only server route is `/api/packet`, which renders a PDF from data POSTed back.

**No vector DB, no workflow engine.** The full programs database is embedded in the system prompt. Claude has the entire eligibility picture in context for every request. Iterate on rules by editing JSON, not pipelines.

**Three demo personas are pre-baked.** `data/scenarios/{maria,james,rose}.json` contain pre-computed analyses. `/demo/[scenario]` loads the fixture into `sessionStorage` and skips the API call — so demos work without an API key.

## Where things live

| Concern | File |
|---|---|
| Runtime model and effort | `ELIGIBILITY_MODEL` and `ELIGIBILITY_EFFORT` in `lib/eligibility.ts` (translation: `TRANSLATION_MODEL`) |
| System prompt | `lib/eligibility.ts` |
| Browser Anthropic client | `lib/claudeBrowser.ts` |
| BYOK localStorage + provider | `lib/userKey.tsx` |
| Programs database (source of truth) | `data/programs.seed.json` |
| Programs database (live build artifact) | `data/programs.json` |
| Source of each program figure (page, date checked) | `data/sources.json` |
| Weekly check of the official pages | `scripts/watch-sources.ts`, `scripts/lib/watch.ts`, `.github/workflows/watch-sources.yml` |
| Program list, lookup by id, counts | `lib/programs.ts` |
| Income tables (FPL, SMI, AMI, Water Bureau) | `lib/incomeTables.ts` |
| ZIP code residency rules | `lib/zip.ts` (shares in `data/zip-residency.json`, built by `scripts/build-zip-table.ts`) |
| Intake zod schema | `lib/intakeSchema.ts` |
| sessionStorage keys + validated readers | `lib/sessionState.ts` |
| Money formatting (`formatUsd`) | `lib/estimate.ts` |
| Results derivation (filters, sorts, likely range) | `lib/results/derive.ts` |
| Results loading state machine | `app/results/useAnalysisLoader.ts` |
| Demo intake fixtures | `lib/scenarios.ts` |
| Demo analysis fixtures | `data/scenarios/*.json` (registered in `lib/demoFixtures.ts`) |
| Landing hidden-gem copy | `lib/hiddenGemHighlights.ts` |
| Site URL, name, description | `lib/site.ts` |
| UI chrome strings + language list | `lib/i18n.ts` |
| PDF packet | `lib/packet.tsx` |
| `.ics` renewal calendar | `lib/calendar.ts` |
| Social card (Open Graph image) | `app/opengraph-image.tsx` |
| Keep-your-coverage check: rules, questions, outcomes | `lib/coverage/` (start at its `README.md`) |
| Keep-your-coverage page and papers | `app/keep-coverage/`, `components/coverage/`, `lib/coverage/documents/` |

## Hard rules

1. **Hidden-gem programs always evaluated.** 14 of the 30 programs are flagged `hidden_gem: true` — they're the differentiator. Never narrow the evaluation set based on heuristics; always send the full database to Claude.
2. **Dollar values grounded in `programs.json`.** Every estimate must come from the official `amount_range` of a program. Never let Claude invent dollar figures.
3. **No server-side `ANTHROPIC_API_KEY` in the hot path.** Personalized analysis runs in the browser with the user's key. Adding a server-side AI route reintroduces cost and privacy concerns. `/api/packet` is the only server route and it does PDF rendering, not AI.
4. **Intake answers never persist server-side.** Stored only in `sessionStorage`. No database, no logging, no analytics on responses.
5. **Demos must work without an API key.** `/demo/[scenario]` reads pre-baked fixtures from `data/scenarios/`. When changing the prompt or programs, re-bake fixtures or the demo path silently serves stale data.
6. **Estimates only — never legal advice.** Always frame results as a starting point requiring caseworker verification.

## Common tasks

**Adding a new program.** Edit `data/programs.seed.json` following the schema in `types/program.ts`. Include a citation to the official program page, and add a source record to `data/sources.json` for each rule and amount (`npm run validate:data` checks the records). Mark `hidden_gem: true` if it's locally-funded and unlikely to be on national screening tools. Run `npm run merge` to write it to `data/programs.json`; never edit that file by hand. Program counts in site copy are derived from `lib/programs.ts`, so they update on their own; never hard-code them.

**Adding an intake question.** Update `IntakeData` in `types/program.ts` and `IntakeSchema` in `lib/intakeSchema.ts` together (a compile-time check fails if they drift), add the step UI in `components/intake/steps.tsx`, then update `lib/scenarios.ts` and the matching eval personas (`npm test` checks they agree) and re-bake.

**Changing the runtime model.** Edit `ELIGIBILITY_MODEL` (and `ELIGIBILITY_EFFORT` if needed) in `lib/eligibility.ts`. The README badge, model name and cost estimate advertise the current value — update them together. Translation uses `TRANSLATION_MODEL`, which the eval does not cover.

**Re-baking demo fixtures.** After changing the system prompt, the model, or the programs database, the pre-baked fixtures in `data/scenarios/*.json` go stale. Run `npm run bake` (alias for `scripts/precompute-scenarios.ts`), which calls `analyzeEligibilityStream()` from `lib/claudeBrowser.ts` directly in Node using `ANTHROPIC_API_KEY` from `.env.local`. It uses the same `ELIGIBILITY_MODEL` and `ELIGIBILITY_EFFORT` as the runtime, so demos match live results. Do NOT add a server-side AI route — that would violate hard rule #3.

**Refreshing program data from official sites.** `scripts/scrape-programs.ts` uses Firecrawl. The seed file is the only source of live values; scrape output is a suggestion that `npm run merge` lists and never applies (`adr/0004`).

**When the source watcher opens an issue.** `npm run watch:sources` runs every Monday in GitHub Actions and opens (or adds to) an issue labelled `source-watch` when an official page no longer holds text the site relies on, or a source record's `changes_on` date has come. The watcher only compares text and never edits anything: read the page yourself first (`adr/0004`). For a program record, edit `data/programs.seed.json` if the figure changed, then the record in `data/sources.json` (`expect`, `checked_on`, `changes_on`), then `npm run merge`, `npm run validate:data`, and re-bake. For a coverage-check quote, edit the rule in `lib/coverage/rules.ts` (and its date in `CHECKED`) or the fact in `lib/coverage/facts.ts`, update the wording files to match, run `check-quotes.ts` against fresh copies of the pages, then `npm test`. Pages listed as "could not be read" say nothing either way; `npm run watch:sources -- --only <id or host>` re-checks one locally.

**Changing a work rule in the keep-your-coverage check.** Edit the rule record in `lib/coverage/rules.ts` (quote, citation, link) and any threshold in `lib/coverage/facts.ts`; wording lives in `lib/coverage/strings.ts`. Save fresh copies of the official pages to a folder and run `npx tsx scripts/coverage/check-quotes.ts <folder>` so every quote is checked word for word, then `npm test`. The check never calls the model, so there is nothing to re-bake.

**Updating the social card.** `app/opengraph-image.tsx` generates the OG image via `next/og` (Satori). Fonts live in `app/_fonts/` (Lora Bold WOFF, Plus Jakarta Sans Bold + Regular TTF). Satori is flexbox-only, doesn't support WOFF2 or unreliable SVG gradients, and requires explicit `display: 'flex'` on every wrapper.

## What's deliberately not here

- **A deterministic rules engine.** Eligibility logic lives in the system prompt (natural language). This was a deliberate hackathon trade-off — fast to iterate, but it means the prompt is the source of truth, not a state machine. The one exception is the keep-your-coverage check (`lib/coverage/`), whose work rules are plain code so it can run without a key; see `adr/0003-plain-code-rules-for-the-coverage-check.md`.
- **A backend database.** Intake and analysis are stateless. Adding storage would also mean adding privacy/compliance considerations the project deliberately avoids.
- **Professional translations.** ES and VI bundles are AI-generated at runtime. Curated translations would be welcome contributions but aren't shipped today.
