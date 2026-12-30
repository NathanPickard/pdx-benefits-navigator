# Write the coverage check's rules as plain code

The "keep your coverage" check at `/keep-coverage` decides whether the federal work rules for the Oregon Health Plan and SNAP appear to apply to a person, and it does so in ordinary TypeScript in `lib/coverage/`, not in the system prompt. The screener keeps its rules in the prompt; this decision covers the coverage check only.

The check exists for people who are about to lose coverage over paperwork, and most of them have no Anthropic API key. A check that calls the model cannot run for them, and a server-side key would break the rule that the app never holds a key or sees answers. The work rules are also a different kind of rule from the screener's: two statutes and two sets of regulations, with fixed ages, hours and dollar thresholds, where a wrong "you are exempt" can cost someone their health plan. That needs the same answer every time, a quote and a citation behind each rule, and tests that a person can read.

Each rule is a data record in `lib/coverage/rules.ts` with the quote, the citation, a link to the official text, the date it was last checked and whether Oregon has settled it. `scripts/coverage/check-quotes.ts` checks every quote word for word against saved copies of the official pages. Only an answer that matches a rule's own words gives an "appears exempt" outcome; grounds that depend on someone else's judgment are shown as "may apply" beside the hours picture, and under-claiming is the direction the code errs in.

## Considered Options

- **Add the work rules to the prompt and the two program records.** Rejected as the only route. It reaches only people with a key, takes about a minute, costs them money, and gives answers that can vary between runs on a question where the person needs the same answer the agency will reach. The program records should still mention the work rules; that is a separate change that needs a re-bake.
- **A server route with the project's own key.** Rejected. Hard rules 3 and 4: no server-side key in the hot path, and answers never reach the server.
- **Move the whole screener to plain code.** Not decided here. The coverage check shows what it takes: about 60 rule records and 200 tests for two programs' work rules.

## Consequences

- There are now two sources of truth for OHP and SNAP: the prompt and program records for eligibility and dollar value, and `lib/coverage/` for the work rules. A change in the law touches the second; `lib/coverage/README.md` says how.
- The rules need upkeep. Oregon has not published its 2027 list of exempt areas or what happens after June 30, 2027, so some records are marked not final and the page says so. Re-run `check-quotes` against fresh copies of the sources when the law or Oregon's pages change.
- The check has no API key path, no server route and no storage. Its papers (exemption letter, hours log, next steps) are drawn as PDFs in the browser with PDFKit, because React-PDF's layout engine is WebAssembly and the site's content security policy blocks that in the browser.
- "Estimates only, never legal advice" still governs every sentence: outcomes say "appears", and each result tells the person to confirm with ODHS or OHA.
