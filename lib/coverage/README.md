# lib/coverage: the "keep your coverage" rules core

Pure TypeScript: no key, network, storage or React. Estimates only; ODHS/OHA decide every case.

## API (import from `lib/coverage`)

```ts
evaluateCoverage(answers: CoverageAnswers, options?: { facts?: UnconfirmedFacts; strings?: CoverageStrings }): CoverageResult
questionPath(answers, options?): { answered: Question[]; next: Question | null; answers: CoverageAnswers }
listQuestions(strings?): Question[]   // all 18, in asking order
citedRuleIds(outcome): RuleId[]       // and RULES: Record<RuleId, Rule>
```

- `CoverageAnswers` (`types.ts`), all optional, one field per question: `benefits`, `age`, `county`,
  `pregnancy`, `medicare`, `tribal`, `caresForChild`, `youngestChildAge`, `health[]`, `situations[]`,
  `school`, `workHours`, `monthlyEarnings`, `otherActivities[]`, `workProgramHours`,
  `volunteerHours`, `otherFacts[]`, `earningsLast6Months`. Missing = not answered; `[]` = none.
- `CoverageResult`: `{ programs (OHP first), caveats, disclaimer }`. `ProgramOutcome.kind`:
  `not_applicable` | `exempt` (`grounds`, easiest proof first) | `meeting` (`activity`) | `short`
  (`activity`, `options`) | `cannot_tell` (`deciders`). All carry `headline`, `reasons` (`met |
  unmet | unknown` + `ruleIds`), `possibleGrounds`, `tell`, `keep`, `timing`, `caveats` (one per
  cited `not_final` rule). Feed `questionPath(...).answers` to `evaluateCoverage`: it drops stale answers.

## Safety rule

Only a `direct` ground (the answer matches the rule's own words) gives `exempt`. A `may_apply` or
`short_term` ground never changes `kind`: it lands in `possibleGrounds`, its claim in `tell`, and
the hours picture is still shown. Unknown facts take the cautious reading.

## Adding or correcting a rule

1. `rules.ts`: edit `RULE_SOURCES`; once checked against the official text, add `id: 'YYYY-MM-DD'`
   to `CHECKED` (sets `verified`, `lastChecked`). Labels, notes and all other text: `strings.ts`.
2. Numbers, ages, dates: `facts.ts` (`OHP_LIMITS`, `SNAP_LIMITS`), each tied to a rule id. Oregon
   decisions: set the value in `UNCONFIRMED_FACTS` and flip the rule's `status` to `final`.
3. New ground: add its strings, rank it in `PROOF_ORDER`, emit it in `evaluateOhp`/`evaluateSnap`.

## Judgment calls the law draft did not settle

- Pregnant is `not_applicable` for both programs; "pregnant in the last 12 months" (our wording)
  only may apply for OHP. SNAP age 65 is outside the rule (draft: "over 65").
- Tribal: enrolled member is direct for both; "can use Indian health services, not enrolled" is
  direct for OHP and only may apply for SNAP.
- Child ground needs parent, guardian or caretaker relative; SNAP's wider "other household member"
  and OHP's "family caregiver" are under-claimed.
- Disability pay is direct for SNAP (7 CFR 273.24(c)) and only may apply for OHP ("medically
  frail... as defined by the Secretary"). Treatment program and VA total rating are direct.
- May-apply only: former foster youth, TANF/JOBS, caring for a disabled person, a health condition,
  OHP via the SNAP work rule (only when SNAP is met by 80 hours). Jail release and hard months
  are `short_term`. Seasonal work with a high 6-month average gives `cannot_tell`.
- OHP income route counts pay from work only. SNAP 30 hours/$217.50 a week is tested on monthly
  answers x 12 / 52 (130 hours, $942.50) and reported as `meeting`, not `exempt`.
- SNAP work + work-program hours are not added, and volunteer hours not counted, until confirmed
  (`UNCONFIRMED_FACTS`); when they would decide it the outcome is `cannot_tell`.
- Missing school/activity answers read as "none"; missing hours, pay (when working) or child's age
  give `cannot_tell`. Medicare "not sure" reads as no and turns a short result into `cannot_tell`.
- A confirmed waived county gives `not_applicable`; with no list every county is "may apply".
  Unverified reports (Oregon start 2027-06-30, Multnomah since 2025-10) stay in code comments.
  The 26 U.S.C. 36B source URL is built by pattern. Homelessness is not asked (no longer exempts).
