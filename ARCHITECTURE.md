# ARCHITECTURE.md

Machine-oriented blueprint. Read this before touching code. Prose rationale lives in `README.md` and `CASE_STUDY.md`; rules live in `CLAUDE.md`. This file is the map.

## 0. Identity

```
what:     BYOK eligibility screener for Portland, OR benefit programs (federal → city)
stack:    Next.js 16 App Router · React 19 · TS · Tailwind 4 · Base UI · zod 4 · @anthropic-ai/sdk
runtime:  Vercel (Node), one server route. All AI calls run in the browser with the user's key.
data:     30 programs in JSON, embedded whole into the system prompt. No DB. No vector store.
model:    ELIGIBILITY_MODEL + ELIGIBILITY_EFFORT in lib/eligibility.ts (shared by runtime, bake, eval);
          TRANSLATION_MODEL for translation
verify:   npm run lint && npm run typecheck && npm run validate:data && npm test && npm run build && npm run test:e2e
          (CI also fails on README drift from fixtures and on high/critical npm audit advisories in prod deps)
```

## 1. Layers

```
┌ app/            routes (pages + 1 API route)                                  ─┐
├ components/     brand/ demo/ intake/ landing/ results/ ui/(button, sonner)     │ UI, mostly client
├ lib/            engine: prompt, browser client, schemas, session state, cache, ┘
│                 i18n, pdf, ics, shared helpers; lib/results/ = pure results derivation
├ types/          program.ts = the shared vocabulary (Program, IntakeData, AnalysisOutput)
├ data/           programs.seed.json → programs.json (runtime) ; scenarios/*.json (demo fixtures)
├ scripts/        data pipeline (scrape/merge/validate), bake, eval harness
└ evals/          REPORT.md scoreboard (runs/ is gitignored)
```

Dependency direction: `app → components → lib → types/data`. `scripts` import `lib` directly (Node, via tsx); shared script helpers live in `scripts/lib/` (`loadDotEnvLocal`, `collectAnalysis`). Nothing imports from `app`.

Shared modules (use these instead of re-deriving):

| need | module |
|---|---|
| program list, lookup, counts, gem-first sort | `lib/programs.ts` (`PROGRAMS`, `PROGRAM_BY_ID`, `PROGRAM_COUNT`, `HIDDEN_GEM_COUNT`, `compareGemThenValue`) |
| money and number formatting (en-US) | `lib/estimate.ts` (`formatUsd`, `formatNumber`, `formatEstimate`, `hasEstimate`) |
| sessionStorage keys and validated readers | `lib/sessionState.ts` (`SESSION_KEYS`, `readStoredIntake`, `readPrebaked`) |
| intake zod schema | `lib/intakeSchema.ts` (`IntakeSchema`, `parseStoredIntakeFields`) |
| results joins, filters, sorts, likely range, text summary | `lib/results/derive.ts` |
| translation merge (strings only) | `lib/results/translation.ts` (`mergeTranslatedStrings`) |
| Income tables (FPL, SMI, AMI, Water Bureau) | `lib/incomeTables.ts` (`incomeLimit`, `renderIncomeTables`) |
| 2026 FPL for UI hints | `lib/fpl.ts` (`fplFor`) |
| ZIP code residency: inside, split, mailing or outside, for the city and the county | `lib/zip.ts` (`zipResidency`, `renderZipRules`) |
| site URL, name, description | `lib/site.ts` |
| landing hidden-gem and marquee copy | `lib/hiddenGemHighlights.ts` (drift-tested against programs.json) |
| demo fixture registry | `lib/demoFixtures.ts` (`DEMO_FIXTURES`, `isDemoSlug`) |
| program category labels, file download | `lib/programLabels.ts`, `lib/download.ts` |

Program counts and dollar figures in copy come from these modules, not literals. Keep `lib/programs.ts` out of client components where possible: it pulls the whole programs JSON into the bundle. Pass counts down from a server page instead (see `app/intake/page.tsx`).

## 2. Request flow (live path)

```
/intake  app/intake/page.tsx (server) → ConversationalForm (client; steps.tsx, fields.tsx)
         seeds from pdx_intake_draft ?? pdx_intake after mount (never during render: no hydration mismatch)
         ──autosaves (debounced)──▶ sessionStorage.pdx_intake_draft (partial answers)
         ──on submit──▶ sessionStorage.pdx_intake (IntakeData; rent fields dropped for non-renters)
                        cancels pending autosave; clears pdx_intake_draft, pdx_prebaked, pdx_demo_simulate
   │ router.push
   ▼
/results  app/results/page.tsx (dashboard) + useAnalysisLoader.ts (state machine), decision order:
   1. pdx_prebaked present?     → demo path (§3), never calls Claude (readPrebaked validates with zod)
   2. no valid pdx_intake?      → redirect /intake (readStoredIntake validates with zod)
   3. no apiKey (useApiKey)?    → state 'needs-key' (ApiKeyControl UI)
   4. resultsCache hit?         → state 'ok' (hash(intake) == cached hash; hash is key-order independent)
   5. else analyzeEligibilityStream(apiKey, intake)
         'progress' {programId} → progress bar, yielded live as ids are regex-sniffed from the stream
         'complete' {output}    → cacheAnalysis + state 'ok'
         'error'    {message}   → state 'error'
   ▼
dashboard: MoneyCounter · FilterChips · BenefitCard[] · ComparisonChart · NearMissSection ·
           UrgencyBanner · RenewalCalendar(.ics via lib/calendar) · LanguageToggle
           (rows derived by lib/results/derive.ts; status views in components/results/StatusViews)
   ├ "Download packet"  POST /api/packet {intake, analysis} → zod-validated (400 on bad body) → PDF
   └ LanguageToggle es/vi → useResultsTranslation → translatePayload() (browser, same key)
                           → mergeTranslatedStrings: only string fields are taken from the translation
```

`lib/claudeBrowser.ts::analyzeEligibilityStream` internals:

```
messages.stream(model, system=[PROMPT w/ cache_control ephemeral], user=today's date in Portland (`lib/today.ts`) + JSON(intake),
                output_config={format: zodOutputFormat(AnalysisOutputSchema), effort}, max_tokens=64000)
→ parsed_output (structured) ?? parseAnalysis(JSON.parse(buffer))
→ up to MAX_ATTEMPTS=2: retry on stop_reason=max_tokens, an incomplete result (`assertAllProgramsCovered`: not exactly one match per program), parse/validation failure, or server error
  (5xx or mid-stream, no status). Client errors (status < 500: bad key, rate limit) and refusals are
  NOT retried. A refusal is caught on message_delta, before the SDK parses its partial JSON.
  Attempts share one seenIds set, so no program_id progress event is emitted twice.
→ deriveEligibility → assertConsistency (warn only) → recomputeTotals → yield complete
```

Post-processing contract (`lib/eligibility.ts`):
- ZIP residency (in the prompt, from `lib/zip.ts`): a split or mailing ZIP is "unknown", so it never excludes anyone. A mostly inside ZIP keeps the estimate; a mostly outside one gets $0 until the person confirms the address.
- Facts the intake does not ask: the prompt decides them in three steps (the answers settle it: yes or no; common or hinted at: "unknown"; rare: "no" with "unless ..." in `detail`). A program's `other_requirements` gives only the outcome, not the reason. `UNASKED_FACTS` in `lib/__tests__/programRules.test.ts` pins them.
- `deriveEligibility`: `eligible = requirements.every(r => r.met !== 'no')`; ineligible ⇒ value 0. Eligible ⇒ the value is kept inside `officialRange` (published range widened by any benefit-kind schedule); an eligible value at or below $0 becomes the published median only when every requirement is "yes" and the published range starts above $0; with an "unknown" requirement it stays $0 (the model's "waits on an unconfirmed fact"). A changed value keeps the model's original in `adjusted_from` (code-only, not in `MatchSchema`), which the eval's dollar scorer reads. Requirements are the audit trail; the model's own `eligible` flag is overridden when requirements exist. Without requirements the model's verdict stands, but an eligible value is still clamped.
- `recomputeTotals`: total / federal_only (federal+oregon) / pdx_specific (portland+multnomah) are recomputed from matches. Never trust model-supplied totals.
- `parseJsonObject`: translation path only. Eligibility uses structured output.

## 3. Demo path (no key)

```
/demo/[scenario]  server page, generateStaticParams over DEMO_SLUGS (maria|james|rose)
   unknown slug → redirect('/intake')
   passes ONLY the chosen fixture to components/demo/DemoLoader (client):
   sessionStorage.pdx_intake        ← lib/scenarios.ts (IntakeData fixture)
   sessionStorage.pdx_prebaked      ← data/scenarios/<name>.json via lib/demoFixtures.ts
   sessionStorage.pdx_demo_simulate ← '1'   (results page fakes streaming progress, then clears)
   router.replace('/results')   (storage write failure → /intake)
```

Fixtures go stale whenever the prompt, model, or programs change. Re-bake: `npm run bake` (needs `ANTHROPIC_API_KEY` in `.env.local`; runs `analyzeEligibilityStream` in Node).

## 3a. Coverage check (no key, no model)

```
/keep-coverage  app/keep-coverage/page.tsx (server) → components/coverage/CoverageCheck (client)
   one question per screen, driven by lib/coverage questionPath(answers)
   → evaluateCoverage(answers): one outcome per program (ohp, snap):
        not_applicable | exempt | meeting | short | cannot_tell
     each with reasons (met | unmet | unknown + rule ids), possible grounds, what to tell
     the agency, proof to keep, timing and caveats
   → papers: lib/coverage/documents builds an exemption letter, hours log and next-steps
     sheet as PDFs in the browser (PDFKit, loaded on first click)
```

Answers live in React state only: no sessionStorage, no localStorage, no cookies, no request. A refresh clears them. The check never calls Claude and adds no server route. Rules are data in `lib/coverage/rules.ts` (quote, citation, source link, `verified`, `lastChecked`, `status`); thresholds and Oregon facts are in `lib/coverage/facts.ts`; all wording is in `lib/coverage/strings.ts`. `lib/coverage/README.md` is the map. Why this is plain code when the screener is not: `adr/0003-plain-code-rules-for-the-coverage-check.md`.

## 4. Browser state (complete list)

| key | store | shape | writer | reader |
|---|---|---|---|---|
| `pdx_anthropic_key` | localStorage | string | lib/userKey.tsx | `useApiKey()` everywhere |
| `pdx_intake` | sessionStorage | IntakeData | ConversationalForm (on submit), DemoLoader | useAnalysisLoader, packet download, ConversationalForm (seed fallback) |
| `pdx_intake_draft` | sessionStorage | in-progress form values | ConversationalForm (debounced autosave; cleared on submit) | ConversationalForm only (seeds the form first; never starts an analysis) |
| `pdx_analysis` | sessionStorage | `{hash, output}` | lib/resultsCache.ts | useAnalysisLoader |
| `pdx_prebaked` | sessionStorage | AnalysisOutput | DemoLoader | useAnalysisLoader |
| `pdx_demo_simulate` | sessionStorage | `'1'` | DemoLoader | useAnalysisLoader (clears after simulation) |

All sessionStorage key names live in `SESSION_KEYS` (`lib/sessionState.ts`); never write the string literals. Stored values are untrusted: read them through the zod-validated readers there (or `readCachedAnalysis`). Nothing else persists. No cookies, no server storage, no analytics on answers.

## 5. Data pipeline

```
programs.seed.json (curated, the only source of live values)
      ▼
scripts/merge-scraped.ts  ──▶  programs.json (runtime artifact; exactly the seed)
      ▲                         lists where the last scrape differs; applies none of it
      │
programs.scraped.json (+_provenance)  ◀──  scripts/scrape-programs.ts (Firecrawl, optional)

scripts/validate-data.ts  (npm run validate:data, in CI)
   asserts: zod schema on BOTH files · programs.json is exactly the seed, field for field ·
            SMI/AMI percentages never stored in income_max_pct_fpl ·
            benefit-kind schedules overlap the published range (else label kind) ·
            data/sources.json matches its schema, has unique ids and names real program fields or tables

data/sources.json          where each figure came from: page, date checked, date it may change, text to find there.
                           Never sent to Claude or the browser.
data/zip-residency.json    share of each ZIP inside Portland and Multnomah County; rebuild with
                           npx tsx scripts/build-zip-table.ts
```

### Source watcher

`npm run watch:sources` (`scripts/watch-sources.ts`, logic in `scripts/lib/watch.ts`) re-reads the official pages and says what changed. `.github/workflows/watch-sources.yml` runs it every Monday and opens an issue labelled `source-watch`, or adds a comment to the one already open. It edits nothing, calls no model and needs no secret: a person reads the page before the seed or a rule is changed ([`adr/0004`](adr/0004-seed-is-the-only-source.md)).

- **Program sources.** For each record in `data/sources.json` with `check: "auto"`, every `expect` text must still be on the page. Every record, `auto` or `manual`, whose `changes_on` date has come (Oregon time) is listed as due for a re-read.
- **Coverage-check quotes.** Each verified rule quote in `lib/coverage/rules.ts` and each Oregon page quote in `lib/coverage/facts.ts` must still be on the page it cites, word for word. The quote list and the matching are the ones `scripts/coverage/check-quotes.ts` uses on saved copies.

Each check ends one of three ways, kept apart: `ok`; `changed` (the page was read and the text is not there); `unreachable` (network error, not HTTP 200, a robot check, almost no text, a file that is not text). An unreachable page is never reported as changed and does not fail the run. Exit code 0: nothing to do; 1: something changed or is due; 2: the watcher itself failed, and no issue is opened.

Each page is fetched once however many records share it, one request at a time per host. eCFR reading pages (`www.ecfr.gov/current/...`) answer a plain fetch with a "request access" page, so `readAddress` in `scripts/lib/watch.ts` reads their text from eCFR's versioner API at the date the title is current to; every other page is fetched as it is. PDFs go through `pdftotext`, in reading order and with `-layout`, so a table row copied from either reading is found.

Edit programs in the seed, add or update the source record for each figure in `data/sources.json`, run `npm run merge` then `npm run validate:data`, then re-bake fixtures. Scraped values are suggestions ([`adr/0004`](adr/0004-seed-is-the-only-source.md)): check one against the official page before copying it into the seed. `data/programs.report.md` records what the last scrape could and could not support with a quote.

Program schema essentials (`types/program.ts`): `id`, `jurisdiction` (federal|oregon|multnomah|portland), `hidden_gem`, `urgency`, `estimated_annual_value{min,max,median}`, optional `benefit_schedule` (authoritative when its `kind` is `benefit`, the default; `partial_benefit`, `copay` and `assessed_value_exemption` rows are context, not dollar values; `per_additional_person` extends a table by household size beyond its last row), `eligibility.*` (income by `income_basis` fpl|smi|ami; boolean status gates; `triggered_by_event`).

## 6. Eval harness

```
npm run eval -- [caseId ...] [--runs N] [--model ID] [--effort LEVEL|default]      scripts/eval/run-eval.ts
   cases/     15 ground-truth EvalCase (personas + income-cliff pairs + trap cases)
   scorers.ts pure: program-set F1, dollar in-range vs the official range (lib/benefitSchedule.ts:
              published range widened by a benefit-kind dollar schedule), confidence agreement
   judge.ts   LLM judge (Haiku) grades reasoning per match
   report.ts  → evals/REPORT.md scoreboard, time and tokens (+ evals/runs/*.json, gitignored)
```

Run it after any prompt or model change. The scoreboard in `evals/REPORT.md` is the merge evidence.

## 7. Invariants (break these and the product is wrong)

1. All 30 programs go to Claude on every analysis. No pre-filtering. `hidden_gem` programs are the product.
2. Dollar estimates must fall inside the program's `estimated_annual_value` or `benefit_schedule`. The eval dollar scorer enforces this.
3. Only server route is `/api/packet` and it does PDF rendering. No `ANTHROPIC_API_KEY` on the server hot path.
4. Intake never leaves the browser except inside the Anthropic request and the packet POST.
5. Demos work with no key. Re-bake after prompt, model, or data changes.
6. Output is framed as estimates requiring caseworker verification.

## 8. Gotchas the code does not confess

- `ELIGIBILITY_MODEL` is advertised in the README badge. `npm run sync:readme` syncs numeric claims; change model and badge together.
- Adaptive thinking was tried and removed on Sonnet 4.6: multi-minute streams, no accuracy gain. Sonnet 5.5 thinks by default and rejects `thinking: disabled`, so `ELIGIBILITY_EFFORT` is `low`. Do not raise it without eval evidence (accuracy, time and tokens).
- `TRANSLATION_MODEL` is separate from `ELIGIBILITY_MODEL` because the eval does not cover translation.
- Progress events come from regex-sniffing `"program_id"` in the partial stream, so progress order equals model output order, not program order. Because progress is yielded from inside the stream loop, leaving the results page stops the analysis at the next streamed event (the loader returns from its `for await`, which closes the SDK stream).
- The loader effect in `app/results/useAnalysisLoader.ts` is guarded against React StrictMode double-invocation; `pdx_demo_simulate` is removed only after the fake stream finishes.
- `translatePayload` returns whatever the model sends back. Never store it directly: `mergeTranslatedStrings` starts from the English analysis and copies only string fields, so totals, `eligible`, estimates and program ids can't drift. `LanguageToggle` keeps the English original and swaps views.
- Income tables live only in `lib/incomeTables.ts`; the system prompt renders them and `lib/fpl.ts` reads the FPL one. For a new year, update the table and `CURRENT_TABLE` there, and the tests with it.
- `IntakeData` (`types/program.ts`) and `IntakeSchema` (`lib/intakeSchema.ts`) are kept in sync by a compile-time equality check; adding an intake field means editing both.
- The `npm test` script lists test globs explicitly. A test in a new `__tests__` directory won't run until its glob is added to `package.json`.
- ES/VI chrome strings are AI-generated at runtime via the same key. `lib/i18n.ts` only ships English.
- CSP in `next.config.ts` limits `connect-src` to `'self'` and `https://api.anthropic.com`. A new external host is silently blocked in the browser until it is added there.
- Tests run on Node's built-in runner (`node:test` + `node:assert/strict` via `tsx`), not Jest or Vitest. Client components cannot be imported in these tests; `scripts/__tests__/fixtures.test.ts` asserts the `SLUG_MAP` invariant as a contract check instead.
- React-PDF cannot run in the browser here: its layout engine is WebAssembly, which the CSP's `script-src` blocks. `/api/packet` renders with React-PDF on the server; the coverage papers are drawn in the browser with PDFKit (`lib/coverage/documents/pdf.ts`, only ever loaded by `import()`).
- `app/opengraph-image.tsx` runs under Satori: flexbox only, explicit `display:flex` on every wrapper, WOFF/TTF fonts from `app/_fonts/`.
- `docs/`, `evals/runs/`, `.env.local` are gitignored. Plans and specs under `docs/superpowers/` are local-only.
- `v1.0-hackathon` tag and the `-hackathon` Vercel alias are frozen. Ongoing work is `main`.

## 9. Where to edit for common changes

| change | touch | then |
|---|---|---|
| eligibility rule or wording | `lib/eligibility.ts` (prompt) | `npm test`, `npm run eval`, `npm run bake` |
| add/edit program | `data/programs.seed.json`, `data/sources.json` | `npm run merge && npm run validate:data && npm run bake` |
| answer a `source-watch` issue | read the page; then the seed and `data/sources.json`, or `lib/coverage/rules.ts` / `facts.ts` | as for a program edit, or `check-quotes.ts` and `npm test` for a quote |
| output shape | `types/program.ts` + `lib/eligibilitySchema.ts` + prompt schema block | tests in `lib/__tests__` |
| results UI | `app/results/page.tsx`, `components/results/*`; data shaping in `lib/results/derive.ts`; loading in `app/results/useAnalysisLoader.ts` | `/demo/maria` for keyless visual check |
| intake question | `components/intake/steps.tsx` (+ `fields.tsx`), `IntakeData` type, `lib/intakeSchema.ts`, `lib/scenarios.ts`, matching eval persona in `scripts/eval/cases/` | `npm test` (drift checks), re-bake |
| landing / about copy with numbers | `components/landing/content.ts`, `lib/hiddenGemHighlights.ts`; counts from `lib/programs.ts` | `npm test` (highlight drift test) |
| PDF | `lib/packet.tsx` | POST `/api/packet` locally |
| work rule in the coverage check | `lib/coverage/rules.ts`, `facts.ts`, `strings.ts` | `npx tsx scripts/coverage/check-quotes.ts <sources folder>`, `npm test`; no re-bake |
| model or effort | `ELIGIBILITY_MODEL` / `ELIGIBILITY_EFFORT` + README badge, model name and cost | eval + bake |

## 10. Size map (largest files, for context budgeting)

```
app/about/page.tsx                     ~700 lines   about, mostly markup
app/results/page.tsx                   ~680         dashboard (state machine is useAnalysisLoader.ts)
scripts/scrape-programs.ts             ~550         Firecrawl, not on the runtime path
components/results/BenefitCard.tsx     ~490
app/page.tsx                           ~460         landing (sections in components/landing/)
components/intake/steps.tsx            ~450         the five intake steps (wizard shell is ConversationalForm, ~300)
lib/packet.tsx                         ~360         react-pdf document
```

Read `types/program.ts` and `lib/eligibility.ts` first. Read the results page only for UI work.
