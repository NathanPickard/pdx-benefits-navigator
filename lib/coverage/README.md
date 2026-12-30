# lib/coverage: the "keep your coverage" rules core

Pure TypeScript: no key, network, storage or React. Estimates only; ODHS/OHA decide every case.

## API (import from `lib/coverage`)

```ts
evaluateCoverage(answers: CoverageAnswers, options?: { facts?: UnconfirmedFacts; strings?: CoverageStrings; today?: string }): CoverageResult
questionPath(answers, options?): { answered: Question[]; next: Question | null; answers: CoverageAnswers }
listQuestions(strings?): Question[]   // all 19, in asking order
citedRuleIds(outcome): RuleId[]       // and RULES: Record<RuleId, Rule>
```

- `CoverageAnswers` (`types.ts`), all optional, one field per question: `benefits`, `age`, `county`,
  `pregnancy`, `medicare`, `tribal`, `caresForChild`, `youngestChildAge`, `health[]`, `situations[]`,
  `school`, `workHours`, `monthlyEarnings`, `householdMonthlyIncome` (OHP only), `otherActivities[]`, `workProgramHours`,
  `volunteerHours`, `otherFacts[]`, `earningsLast6Months`. Missing = not answered; `[]` = none.
- `CoverageResult`: `{ programs (OHP first), caveats, disclaimer }`. `ProgramOutcome.kind`:
  `not_applicable` | `exempt` (`grounds`, easiest proof first) | `meeting` (`activity`) | `short`
  (`activity`, `options`) | `cannot_tell` (`deciders`). All carry `headline`, `reasons` (`met |
  unmet | unknown` + `ruleIds`), `possibleGrounds`, `tell`, `keep`, `timing`, `caveats` (one per
  cited `not_final` rule). Feed `questionPath(...).answers` to `evaluateCoverage`: it drops stale answers.
- `today` (optional, ISO date, both functions): the day the result is for. Default: today's date
  in Oregon (`todayInOregon()`). Only the dated SNAP county list reads it. For a given `today` the
  same answers always give the same result; pass the same `today` to both functions.
- Two results carry an extra field, and a headline that says what they rest on:
  - `exempt` with `lastsWhile: 'snap'`: OHP, and the only ground is that the SNAP work rule applies
    to the person. It also carries `activity` and `options`: the OHP rule on its own, which is
    what applies if SNAP stops. Show them.
  - `not_applicable` with `through: '2026-12-31'`: SNAP, in a county on Oregon's dated exempt
    list. The reasons go on to say where the person would stand if the rule returns.
- A `short` result with a possible ground uses a longer headline ("... A reason you gave may exempt
  you. Ask ODHS."). Headlines other than the five plain ones are in `strings.headlineVariants`.

## Safety rule

Only a `direct` ground (the answer matches the rule's own words) gives `exempt`. A ground that a
doctor or the agency decides on judgment (`may_apply`), or that lasts a month or a few
(`short_term`), never changes `kind`: it lands in `possibleGrounds`, its claim in `tell`, and the
hours picture is still shown. A ground that turns on one fact the questions do not capture is also
`may_apply`, and comes with a decider naming that fact: it turns `short` into `cannot_tell`, never
into `exempt`. Unknown facts never give `exempt`, `not_applicable` or `meeting`.

For a person on both programs, OHP is never `exempt` on the SNAP ground when the SNAP result is
`exempt` or `not_applicable`, or while a SNAP exemption may apply (`__tests__/property.test.ts`).

## Sources and verification

Every rule in `rules.ts` was read against the official text on 2026-12-28 (`CHECKED`; three rules
added on 2026-12-29 carry that date). `CHECKED` lists each rule by hand: one that is not in it is unverified. A rule's
`quote` is verbatim (`…` marks an omission), `citation` names the statute paragraph and the
regulation that gives the operative definition, and `url` is the page the quote is on:

| Source | URL |
|---|---|
| 42 U.S.C. 1396a(xx), (a)(10)(A)(i)(IX), (e)(5), (e)(14)(L), (e)(16) | https://uscode.house.gov/us/usc/t42/s1396a/ |
| 7 U.S.C. 2015(d)(2), (o) | https://uscode.house.gov/us/usc/t7/s2015/ |
| Pub. L. 119-21, secs. 10102, 71107, 71119 | https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm |
| 42 CFR 435.550-435.563 (interim final rule, 91 FR 33348) | https://www.ecfr.gov/current/title-42/section-435.554 and siblings |
| 7 CFR 273.24, 273.7(b) | https://www.ecfr.gov/current/title-7/section-273.24 |
| 91 FR 33348 (June 3, 2026), preamble at 33377 | https://www.govinfo.gov/content/pkg/FR-2026-06-03/pdf/2026-11094.pdf |
| Oregon (ODHS/OHA) | pages under https://www.oregon.gov/, quoted in `UNCONFIRMED_FACTS[*].sources` and `OREGON_WORDING` |

The old `uscode.house.gov/view.xhtml?req=granuleid...` addresses return 404 and must not come back
(`__tests__/sources.test.ts`). To re-check after the law or a page changes:

```sh
# download the pages above into a folder (HTML, XML, text or PDF), then:
npx tsx scripts/coverage/check-quotes.ts <folder>
```

It reports, for each verified rule, each Oregon fact and each Oregon wording, whether the quote appears verbatim in a
file (whitespace, entities and soft hyphens are normalised; `…` splits a quote into pieces that
must appear in order) and exits 1 on any miss. A rule whose quote is no longer found must lose its
`CHECKED` date until it is re-read.

## Adding or correcting a rule

1. `rules.ts`: edit `RULE_SOURCES` with a verbatim quote; once checked against the official text,
   give it a date in `CHECKED` (sets `verified`, `lastChecked`). Labels, notes and all other text: `strings.ts`.
2. Numbers, ages, dates: `facts.ts` (`OHP_LIMITS`, `SNAP_LIMITS`), each tied to a rule id. Oregon
   decisions: set the value and its `sources` in `UNCONFIRMED_FACTS` and set the rule's `status`.
   Oregon details with no switch in the engine (county list, dates) are in `OREGON_DETAILS`.
   Oregon's own words for an exemption, where the engine leans on them, are in `OREGON_WORDING`.
3. New ground: add its strings, rank it in `PROOF_ORDER`, emit it in `evaluateOhp`/`evaluateSnap`.

## What the texts settled

- OHP through SNAP: 42 CFR 435.554(c)(7) excludes a member of a SNAP household who is "not exempt
  from a work requirement". CMS (91 FR 33377) reads that as "subject to" the general work rule or
  the time limit, and "the State does not need to confirm that the individual is in fact
  compliant". Oregon: "if you are exempt from SNAP work rules, you still need to meet OHP's". So,
  for a person on both, by what the SNAP side finds:
  - SNAP `short`, or `cannot_tell` only on how hours are counted: the ground is direct. OHP is
    `meeting` if the person meets the OHP rule itself (the SNAP ground is a second reason),
    `exempt` with a lasting ground first if they have one, and otherwise `exempt` with
    `lastsWhile: 'snap'`, the conditional headline, the OHP hours picture and the ways to meet it.
  - SNAP `meeting` on hours: the same ground; such a person always meets the OHP rule too.
  - SNAP `exempt`, `not_applicable`, or meeting through 30 hours a week or its wage (an exemption,
    7 U.S.C. 2015(d)(2)(E)): no SNAP ground, and the OHP result says SNAP does not exempt them.
  - SNAP has a ground that only may apply, an unanswered question, or an unsettled county: the
    ground is `may_apply` and OHP is `cannot_tell` (unless OHP is settled in its own right),
    naming the SNAP question. It is never `short` on an open SNAP question and never `exempt`.
  - Ages 60 to 64: the time limit covers ages 18 to 64, so the ground applies; no special case.
- Former foster youth (OHP): 435.554(c)(1) points to 1396a(a)(10)(A)(i)(IX): under 26, in foster
  care at 18, and on Medicaid while in foster care. The option now says all of that, so under 26
  it is direct. (The group's fourth test, not being in a mandatory group, cannot hurt: such a
  person is outside the rule under 435.553(a)(3).)
- TANF: 435.554(c)(6) "compliant with any requirements imposed by the State"; 7 CFR
  273.7(b)(1)(iii) "subject to and complying with any work requirement under title IV". The option
  now says "I am meeting its work rules", so it is direct for both programs.
- Recently pregnant (OHP): 435.554(c)(10) covers a person "entitled to postpartum medical
  assistance" under 1396a(e)(5) or (e)(16), and both ask that she got Medicaid "while pregnant".
  That is not asked, so it is the decider: `cannot_tell`.
- SSI or SSDI (OHP): 435.554(c)(5)(i) needs a listed condition ("disabled as defined in section
  1614") and that it "significantly impairs" meeting the rule. But a person on SSI is in a
  mandatory group and outside the rule (435.553(a)(3); Oregon: the rule covers people who "Don't
  get" SSI), and Oregon's table lists "Receiving ... SSDI or ... SSI" with "Tell us this applies".
  The answer matches Oregon's own words, so it is a direct ground: `exempt`, with "tell ODHS you
  get SSI or SSDI" and the award letter as proof. This was the owner's call; it was `cannot_tell`
  before, on the reading that the list sits under conditions that "may qualify". Other
  disability pay stays a judgment ground.
- OHP income is MAGI-based household income (42 CFR 435.552(f)(2)), so `householdMonthlyIncome` is
  asked when own pay is under $580 and either figure reaching $580 meets the rule. Whose income
  counts is for ODHS, and MAGI can be lower than reported pay, so the result says ODHS decides what
  counts and the pay questions ask people who work for themselves to subtract their costs (Oregon:
  "before taxes/after costs"). The question lists what Oregon leaves out (SSI, SNAP, child support, tax
  refunds, most VA benefits). With the question not answered (or not an amount) and nothing else
  meeting the rule, the result is `cannot_tell` with that question as the decider, never `short`.
- OHP notice: 30 calendar days from receipt, received 5 days after the notice date (435.558).
  Losing OHP under the rule does not bar re-applying; Marketplace help is not available for it.
- OHP caregiver of a disabled person: 435.554(c)(3) asks for regular care, and 80 hours a month if
  the person is neither family nor in the home; still `may_apply`. A child of 13 or younger need
  not live with the caregiver; the question asks about a child in the home, so that case is only
  pointed to ODHS (under-claim).
- OHP school means high school, GED, college or a career and technical program (435.552(d)); the
  question was narrowed. Below half-time, class time counts as hours (3 a week per credit hour);
  credit hours are not asked, so this is pointed out and not counted.
- Hours are asked for as the rules count them, since the engine counts what it is given: work-program
  hours without job search alone, and for OHP only volunteer hours with a public agency or nonprofit.
- SNAP work, volunteer and work-program hours add up (7 CFR 273.24(a)(1)(iii), (a)(2)(iii);
  Oregon: "Any mix of the above").
- SNAP exemptions follow the amended statute, not 7 CFR 273.24(c), which still says "55 years of
  age or older" and still lists homeless people, veterans and former foster youth. Top age: the
  statute says "over 65 ... years of age" and ODHS applies the rule to ages 18-64, so a person
  who has turned 65 is outside it.
- SNAP VA rating: 273.24(c)(2)(i) asks for "receiving ... disability benefits". The answer
  "I get ... VA disability" is direct; a rating alone is `may_apply` (ground key
  `snap_disability_benefits`, wording from `groundVariants.snap_veteran_rating`).

## Oregon, as published on 2026-12-28

- OHP: starts January 1, 2027; no closure or denial for the rule through June 30, 2027, and
  nothing published for after, so from 2027-07-01 the result says that date has passed and to ask
  ODHS (`ohpNoClosureEnded`; update `ohpNoClosureThrough` if Oregon moves it); one month checked at
  application and at least one of the six months before a renewal, so the hospital question asks
  about the last 6 months; hard months are excused; six-month renewals "late 2027", no date
  (`ohp.timing.six_month_renewal` is `not_final`).
- SNAP: time limit in force statewide since December 2025 except Crook, Gilliam, Jefferson, Lake,
  Morrow, Sherman and Wheeler counties and five Tribal lands "through 2026" ("counties may change
  at the start of each calendar year"). The 2027 list is not published. So the answer is dated
  (`OREGON_DETAILS.snapExemptThrough`): through 2026-12-31 a person in one of the seven counties
  is `not_applicable` with `through` set and a headline that says so; from 2027-01-01 the county
  is the decider and a person who would be short is `cannot_tell`
  (`snap.timing.area_waiver` is `not_final`). When the 2027 list is out, update the list, the
  year and the date together. Tribal lands are not asked.
- SNAP "$580 a month": on the ODHS page, not in federal law, and worded two ways (own earnings,
  household income). ODHS says pay this high "may already meet the rules", so with fewer than 80
  hours it is the one thing that decides the result: `cannot_tell` with decider
  `snap_oregon_pay` ("ask ODHS to count your pay"), never `short` and never `meeting`
  (`snap.activity.oregon_earnings`, `not_final`). The hours gap is still shown.
- SNAP 30 hours of minimum wage: the statute is weekly, $217.50, which is $942.50 a month averaged
  over a year. ODHS publishes "$935.25 a month" ($217.50 x 4.3;
  `UNCONFIRMED_FACTS.snapOregonThirtyHourMonthlyPay`). ODHS runs the program and publishes the
  figure it uses, so pay from $935.25 up meets the pay route (reason `snap_wages_met_monthly`
  below $942.50, `snap_wages_met` from there up). With the Oregon figure set to `null` only the
  weekly line counts.
- Oregon lists two SNAP exemptions the federal text does not name as such: a person who "can get
  care from Indian Health Services" and "a veteran with a disability rating ... at any percent"
  (`OREGON_WORDING`). See the judgment calls below.
- Former foster youth age: the OHP page says "now 19-26"; the both-programs page says "age 25 or
  younger"; federal law says under 26.
- Not published: good-cause rules for SNAP, what proof OHP will take in 2028, the 2027 exempt areas.

## Judgment calls that remain

- Pregnant is `not_applicable` for both programs. "Pregnant in the last 12 months" is `cannot_tell`
  for OHP (above) and nothing for SNAP.
- Tribal: enrolled member or Alaska Native (one answer, so the wording always says both) is direct for both; "eligible for care as an Indian, not enrolled" is
  direct for OHP (the statute names IHS eligibility). For SNAP the statute does not name it and
  Oregon lists it, so whether ODHS applies it is the decider: `cannot_tell`, never `short`.
- SNAP VA rating, total or lower, with no disability pay stays `short` with the ground to claim. A
  rating below 100% (`veteran_partial`) is asked for SNAP only; OHP needs a total one. Oregon lists
  "a rating at any percent", which reads as the disability-pay ground, and the health question
  has already asked about disability pay; the answer to it was no. Changing this to `cannot_tell`
  is one decider in `evaluateSnap`.
- Grounds that a doctor or the agency decides on judgment stay `short` with the hours gap, even
  when that ground is the only thing between the person and `short`: a health condition, other
  disability pay (OHP), caring for a disabled person. The person cannot supply the deciding
  fact, and the hours are the part they can act on. The headline now says "A reason you gave may
  exempt you. Ask ODHS.", so it is not buried. The same goes for jail release (federal 3 months;
  Oregon looks back 4 or 9) and hard months, which are `short_term`.
- A person on both programs with such a ground on the SNAP side gets `cannot_tell` for OHP, not
  the SNAP ground: if ODHS grants the SNAP exemption, the SNAP ground is gone, and whether the
  OHP judgment ground then holds is a separate decision.
- Former foster youth at exactly 26: federal law says under 26, so the result is `short`; the
  Oregon OHP page's "19-26" is shown as a ground that may apply. Past 26, nothing.
- Unsettled county and OHP: where the time limit is off, SNAP's general work rules may still
  cover the person, and CMS counts either rule; Oregon's pages speak only of "SNAP work rules".
  Nobody has said which reading Oregon uses, so for a person on both in one of the seven
  counties (before or after the date), or who is not sure of the county, OHP is `cannot_tell`
  with the county as the decider. It is not `exempt` through SNAP and not `short`.
- County "not sure", or not answered, is the decider for SNAP (`cannot_tell`), like Medicare
  "not sure" for OHP. It only decides a result that would otherwise be short.
- Less-than-half-time school credit (OHP) still does not change `short`: it is pointed out in
  the reasons, and how many credit hours a person has is not asked.
- One place stays cautious where a second independent set of test cases, written from the law,
  wanted more: caring for a person who cannot care for themselves for SNAP (`short` with "a
  reason you gave may exempt you", where that set wanted `cannot_tell`; whether the person is
  "incapacitated" is ODHS's judgment).
- Child ground needs parent, guardian or caretaker relative; SNAP's wider "other household member"
  and OHP's "family caregiver" are under-claimed.
- Seasonal work with a high 6-month average gives `cannot_tell`.
- SNAP 30 hours/$217.50 a week is tested on monthly answers x 12 / 52 (130 hours, $942.50) and
  reported as `meeting`, not `exempt`.
- Missing school/activity answers read as "none"; missing hours, pay (when working), child's age
  or county (SNAP) give `cannot_tell`. Medicare "not sure" turns a short result into `cannot_tell`.
- A county marked `waived` in the facts gives `not_applicable`; none is. Not asked: jail or prison
  now, homelessness (no longer exempts), Tribal land of residence, SNAP good cause for a given month.
