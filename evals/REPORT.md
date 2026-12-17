# Eval Report

- Date: 2026-12-15T23:38:44.715Z
- Eligibility model: claude-sonnet-5-5
- Effort: low
- Judge model: claude-haiku-4-5-20251001
- Git SHA: 2cf1e62 (Note: the `unhoused` confidence expectation for `oregon-eitc` was added afterward and the saved outputs re-scored offline; no new model calls)
- Runs per case: 3
- Cases: 15

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 1.00 | 1.00 | 1.00 | 100% | 50% | 81% |  |
| maria (run 2) | 1.00 | 1.00 | 1.00 | 100% | 0% | 78% |  |
| maria (run 3) | 1.00 | 1.00 | 1.00 | 100% | 50% | 81% |  |
| james (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 88% |  |
| james (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 89% |  |
| james (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 67% |  |
| rose (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| rose (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 53% |  |
| rose (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 71% |  |
| cliff-snap-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 76% |  |
| cliff-snap-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 68% |  |
| cliff-snap-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 75% |  |
| cliff-snap-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 84% |  |
| cliff-snap-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 89% |  |
| cliff-snap-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 71% |  |
| cliff-ohp-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 80% |  |
| cliff-ohp-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| cliff-ohp-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| cliff-ohp-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| zip-gresham (run 1) | 1.00 | 1.00 | 1.00 | 94% | — | 67% |  |
| zip-gresham (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 67% |  |
| zip-gresham (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 56% |  |
| rent-increase-9pct (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 72% |  |
| rent-increase-9pct (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 70% |  |
| rent-increase-9pct (run 3) | 1.00 | 1.00 | 1.00 | 95% | — | 83% |  |
| eviction-notice (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 75% | unstable |
| eviction-notice (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 75% | unstable |
| eviction-notice (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 85% | unstable |
| veteran-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 80% |  |
| veteran-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 80% |  |
| veteran-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| senior-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 79% |  |
| senior-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| senior-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| pregnant-household (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 81% |  |
| pregnant-household (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| pregnant-household (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| unhoused (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 67% |  |
| unhoused (run 2) | 1.00 | 1.00 | 1.00 | 94% | 100% | 75% |  |
| unhoused (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 81% |  |
| kids-credit-no-income (run 1) | 1.00 | 1.00 | 1.00 | 90% | 100% | 76% | unstable |
| kids-credit-no-income (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 80% | unstable |
| kids-credit-no-income (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 81% | unstable |
| Aggregate | 1.00 | 1.00 | 1.00 | 99% | 90% | 79% |  |

## Speed and tokens

Analysis requests only, retries included. The judge is not counted, and neither are analyses that failed.

| case | seconds | requests | input | cache write | cache read | output |
| --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 68.2 | 1 | 220 | 0 | 32620 | 10565 |
| maria (run 2) | 86.9 | 1 | 220 | 0 | 32620 | 13238 |
| maria (run 3) | 93.2 | 1 | 220 | 0 | 32620 | 13947 |
| james (run 1) | 70.4 | 1 | 189 | 0 | 32620 | 10981 |
| james (run 2) | 62.4 | 1 | 189 | 0 | 32620 | 10029 |
| james (run 3) | 72.0 | 1 | 189 | 0 | 32620 | 11208 |
| rose (run 1) | 71.2 | 1 | 175 | 0 | 32620 | 11046 |
| rose (run 2) | 64.4 | 1 | 175 | 0 | 32620 | 10115 |
| rose (run 3) | 72.6 | 1 | 175 | 0 | 32620 | 11094 |
| cliff-snap-under (run 1) | 72.6 | 1 | 198 | 0 | 32620 | 11170 |
| cliff-snap-under (run 2) | 73.8 | 1 | 198 | 0 | 32620 | 11276 |
| cliff-snap-under (run 3) | 75.9 | 1 | 198 | 0 | 32620 | 11612 |
| cliff-snap-over (run 1) | 83.8 | 1 | 198 | 0 | 32620 | 12656 |
| cliff-snap-over (run 2) | 90.6 | 1 | 198 | 0 | 32620 | 13525 |
| cliff-snap-over (run 3) | 76.5 | 1 | 198 | 0 | 32620 | 11577 |
| cliff-ohp-under (run 1) | 66.6 | 1 | 192 | 0 | 32620 | 10290 |
| cliff-ohp-under (run 2) | 65.9 | 1 | 192 | 0 | 32620 | 10496 |
| cliff-ohp-under (run 3) | 66.9 | 1 | 192 | 0 | 32620 | 10379 |
| cliff-ohp-over (run 1) | 47.9 | 1 | 192 | 0 | 32620 | 7785 |
| cliff-ohp-over (run 2) | 81.8 | 1 | 192 | 0 | 32620 | 12338 |
| cliff-ohp-over (run 3) | 45.8 | 1 | 192 | 0 | 32620 | 7620 |
| zip-gresham (run 1) | 79.4 | 1 | 220 | 0 | 32620 | 12236 |
| zip-gresham (run 2) | 76.3 | 1 | 220 | 0 | 32620 | 11907 |
| zip-gresham (run 3) | 74.5 | 1 | 220 | 0 | 32620 | 11504 |
| rent-increase-9pct (run 1) | 51.8 | 1 | 216 | 0 | 32620 | 8517 |
| rent-increase-9pct (run 2) | 53.3 | 1 | 216 | 0 | 32620 | 8707 |
| rent-increase-9pct (run 3) | 55.1 | 1 | 216 | 0 | 32620 | 8968 |
| eviction-notice (run 1) | 81.9 | 1 | 198 | 0 | 32620 | 12449 |
| eviction-notice (run 2) | 79.8 | 1 | 198 | 0 | 32620 | 11916 |
| eviction-notice (run 3) | 69.0 | 1 | 198 | 0 | 32620 | 10538 |
| veteran-renter (run 1) | 47.1 | 1 | 192 | 0 | 32620 | 7728 |
| veteran-renter (run 2) | 49.3 | 1 | 192 | 0 | 32620 | 8109 |
| veteran-renter (run 3) | 48.8 | 1 | 192 | 0 | 32620 | 8145 |
| senior-renter (run 1) | 43.4 | 1 | 189 | 0 | 32620 | 7146 |
| senior-renter (run 2) | 42.7 | 1 | 189 | 0 | 32620 | 6985 |
| senior-renter (run 3) | 44.8 | 1 | 189 | 0 | 32620 | 7401 |
| pregnant-household (run 1) | 45.9 | 1 | 192 | 0 | 32620 | 7565 |
| pregnant-household (run 2) | 47.9 | 1 | 192 | 0 | 32620 | 7758 |
| pregnant-household (run 3) | 43.7 | 1 | 192 | 0 | 32620 | 7149 |
| unhoused (run 1) | 46.6 | 1 | 193 | 0 | 32620 | 7583 |
| unhoused (run 2) | 47.9 | 1 | 193 | 0 | 32620 | 7899 |
| unhoused (run 3) | 45.4 | 1 | 193 | 0 | 32620 | 7451 |
| kids-credit-no-income (run 1) | 53.7 | 1 | 200 | 0 | 32620 | 8576 |
| kids-credit-no-income (run 2) | 56.2 | 1 | 200 | 0 | 32620 | 9068 |
| kids-credit-no-income (run 3) | 51.1 | 1 | 200 | 0 | 32620 | 8410 |
| Mean | 63.2 | 1 | 198 | 0 | 32620 | 9926 |

## Failures

### maria

#### maria (run 1)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: The reasoning contradicts the program definition by stating children qualify at 305% FPL when OHP sets children's limit at 305% FPL but the household income of $48,000 exceeds the 4-person FPL ceiling of $66,000 (200% of $33,000), making the eligibility determination internally inconsistent with the stated reasoning.
- Judge failure: pdx-renter-relocation: Determination does not verify that the household resides in Portland (zip 97218 is Portland-eligible per reference tables, but reasoning never confirms residency requirement); does not confirm landlord owns 2+ units; does not confirm tenant made written demand within 45 days; and does not verify the triggering rent increase exceeded 10% (12% is stated in intake but program requires explicit confirmation of this condition).
- Judge failure: erdc: Monthly income calculation is incorrect: $48,000 annual ÷ 12 = $4,000/month, but this contradicts the benefit schedule which shows Family of 4 income bands in ranges like $2,750–$4,124.99 (copay $5), not a single $4,000 figure placing them in a $5 copay band—the actual band for $4,000/month is $2,750–$4,124.99 which yields $5 copay, so the copay conclusion is correct but the reasoning misstates the income figure as placing them 'roughly' in a band when it precisely falls within one.
- Judge failure: nw-natural-bill-discount: Reasoning states 30% discount tier applies to income $36,909–$55,362, but the program table shows 30% discount applies only to Oregon income $36,909–$55,362; household income of $48,000 falls in that range, so the discount percentage is correct, but the reasoning omits that this program requires the applicant to be a NW Natural customer, which is not confirmed in the intake data.

#### maria (run 2)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Confidence disagreement: school-meals: expected high, got medium
- Judge failure: nw-natural-bill-discount: Reasoning states a 30% discount, but household income of $48,000 falls in Oregon's $36,909–$55,362 band, which yields a 30% discount per the benefit schedule—this is correct, but the reasoning does not acknowledge the income threshold check against 60% SMI ($77,550 for 4-person) that must be satisfied first, and provides no verification that the household meets the SMI eligibility requirement.
- Judge failure: school-meals: Reasoning attributes a 130% FPL free-meal threshold to this program, but the program definition specifies 185% FPL income eligibility with no mention of free vs. reduced-price tiers or SNAP linkage.
- Judge failure: lifeline: The reasoning assumes qualification through SNAP/OHP enrollment without evidence in the intake, contradicting the program's explicit requirement that enrollment must be confirmed ('you do not need both' implies income OR confirmed enrollment, not speculation about likely enrollment).
- Judge failure: trimet-low-income-fare: Reasoning states estimate is for one adult rider, but household has 4 people including 2 children; unclear if determination accounts for actual household composition or eligibility scope.
- Unjudged: 3

#### maria (run 3)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Children qualify under 305% FPL limit ($100,650 for 4-person household), not just the 2 children; adult income limit is 138% FPL ($45,540), and household income of $48,000 exceeds this, making only children eligible—but reasoning incorrectly suggests adults are 'slightly over' when they exceed the limit by $2,460, and the determination assigns value only to children without addressing whether partial household coverage is how OHP operates.
- Judge failure: school-meals: Program eligibility threshold is 185% FPL, not a reduced-price tier; reasoning misapplies a different program's pricing structure to this eligibility determination.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively establish that household income meets the 200% FPL threshold ($66,000 for 4-person household); $48,000 annual income qualifies, but the determination does not verify this calculation or address the income limit requirement.
- Judge failure: summer-ebt: Reasoning does not verify income eligibility: $48,000 annual income exceeds 185% FPL limit of $61,020 for a 4-person household, so the household does not meet the program's income requirement.

### james

#### james (run 1)

- Judge failure: trimet-low-income-fare: Age 18-64 requirement cannot be verified; intake contains no age field, so eligibility cannot be affirmatively determined against the program's explicit age_min and age_max constraints.
- Judge failure: pdx-garbage-discount: Reasoning does not verify Water Bureau Tier 2 enrollment, which is a mandatory requirement; it assumes eligibility without confirming this prerequisite condition.
- Unjudged: 1

#### james (run 2)

- Judge failure: advsd: Household zip code 97203 is in Portland/Multnomah County, but program eligibility requires residence in Multnomah County specifically; the reasoning does not verify this geographic requirement was checked.
- Judge failure: trimet-low-income-fare: Reasoning does not explain how income of $0 qualifies under the 200% FPL income limit ($31,920), and does not address the age requirement (18–64) which cannot be verified from the intake.

#### james (run 3)

- Judge failure: pge-iqbd: Reasoning states income qualifies for 80% discount tier, but household income of $0 is well below the 60% SMI ceiling ($40,326 for 1-person); no income tier analysis is shown to justify the 80% claim.
- Judge failure: pdx-water-fa: Reasoning asserts household qualifies for 'deepest tier' and garbage bill discount, but program definition limits Tier 2 (30% AMI) discount to homeowners at that tier; determination does not verify homeowner meets 30% AMI threshold (~$26,950 for 1-person) or establish which tier applies.
- Judge failure: advsd: Applicant's zip code 97203 is in Portland/Multnomah County, but the program eligibility requires residence in 'multnomah' and the reasoning does not verify this geographic requirement was checked.
- Judge failure: lifeline: Reasoning states household 'Qualifies by income' but household annual income is $0, which is at 0% FPL (well below 135% FPL threshold of $21,546), making income-based qualification true but the reasoning does not affirmatively establish the household's actual eligibility path—it hedges with 'likely by SNAP/OHP enrollment' without confirming enrollment status from intake data, which shows no such confirmation.
- Judge failure: pdx-garbage-discount: Determination does not verify that the household is enrolled in Portland Water Bureau Tier 2 assistance, which is a mandatory eligibility requirement; income alone is insufficient.
- Judge failure: pdx-parks-access-discount: Reasoning contradicts the program's benefit schedule: a 90% discount on a $106 pass would cost $10.60, not $53; the $53 figure corresponds to a 50% discount, not 90%.

### rose

#### rose (run 1)

- Judge failure: advsd: Reasoning does not verify residency in Multnomah County; zip code 97266 is in Portland/Multnomah, but the determination provides no explicit confirmation of this required eligibility criterion.
- Judge failure: trimet-low-income-fare: Age-based reasoning contradicts program definition: TriMet low-income fare requires age 18–64; seniors 65+ are explicitly excluded from this program and qualify only under a separate senior program.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the four key eligibility requirements: homeownership (stated), single-family house (not stated), Water Bureau Tier 2 enrollment (not stated), and account holder status (not stated). Income alone is insufficient.

#### rose (run 2)

- Judge failure: snap: Reasoning fails to apply the senior exemption from gross income limit: household has a senior (has_senior_in_household: true), so only net income test applies, making gross income requirement unknown per program rules.
- Judge failure: ohp: Reasoning applies 138% FPL (adult limit) but program definition specifies 200% FPL as income_max_pct_fpl; 138% is an 'other requirement' note, not the binding ceiling.
- Judge failure: nw-natural-bill-discount: Reasoning states '50% discount tier' but Oregon income table shows $21,600 qualifies for 85% discount (≤$18,454 is incorrect; actual threshold is $18,454, and $21,600 falls in $18,455–$36,908 range yielding 50%), so the discount percentage is correct by coincidence, but the reasoning does not explain which income band applies.
- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97266 is in Portland/Multnomah, but reasoning never confirms this required eligibility criterion.
- Judge failure: lifeline: Reasoning states applicant is 'just over the income limit' but $21,600 annual income is below 135% FPL for 1-person ($21,546), making them eligible by income alone without requiring SNAP/OHP enrollment.
- Judge failure: trimet-low-income-fare: The reasoning assumes an age range (60-64) that contradicts the program's explicit age_max of 64 and age_min of 18; the program defines eligibility for ages 18–64, not 60+, and separately notes seniors 65+ qualify under a different pathway without income verification.
- Judge failure: pacific-power-lid: Reasoning contradicts program definition: the program states to report 'no estimate (0)' when Pacific Power service is unconfirmed, but then to 'tell the resident to check which company sends their electric bill'—not to assume PGE serves the area. The determination assumes PGE serves 97266 without confirming Pacific Power service, violating the explicit instruction.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the three critical eligibility requirements: zip code 97266 residence in Portland (✓ confirmed), homeownership status (✓ confirmed), and Water Bureau Tier 2 enrollment (✗ not confirmed in household data).

#### rose (run 3)

- Judge failure: cep-weatherization: Reasoning does not affirmatively verify the age requirement (55+) or disability status needed for CEP Weatherization; household has_disability=false and no age data provided, leaving the core eligibility criterion unconfirmed.
- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97266 is in Portland/Multnomah, but the reasoning never confirms the must-reside-in requirement was checked.
- Judge failure: lifeline: Income limit calculation contradicts reference tables: $21,600 is well below 135% FPL for 1-person ($21,546), so applicant qualifies by income alone without needing SNAP/OHP enrollment.
- Judge failure: trimet-low-income-fare: Reasoning contradicts program definition: applicant has_senior_in_household=true and employment_status=retired, which strongly suggests age 65+, making them ineligible for the age 18-64 requirement; the determination should address the age-65+ senior pathway or fail on age grounds, not assume age 18-64 eligibility.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the three critical eligibility requirements: homeownership status (stated as 'own' but not confirmed as single-family house), Water Bureau Tier 2 enrollment (not mentioned in reasoning), or Portland residence (zip 97266 is Portland but not stated in reasoning).

### cliff-snap-under

#### cliff-snap-under (run 1)

- Judge failure: oregon-eitc: The phase-out calculation is incorrect: at $35,000 income with one child, the phase-out should apply to ($35,000 - $23,350) = $11,650, but the federal credit computation and resulting Oregon credit of $222 do not follow the stated formula correctly.
- Judge failure: advsd: Household is in zip 97206 (Portland), but program requires residence in Multnomah County only; the determination does not verify or address the geographic eligibility requirement.
- Judge failure: trimet-low-income-fare: Determination does not verify residency in Multnomah County, which is a stated requirement; zip 97206 is Portland but the program explicitly requires 'must_reside_in: [multnomah]' and reasoning does not confirm this.
- Judge failure: pdx-parks-access-discount: Reasoning fails to verify the household's income against the program's stated guideline of $58,000 for a family of 3; actual income is $35,000, which is eligible, but the determination omits this required income check.
- Unjudged: 3

#### cliff-snap-under (run 2)

- Judge failure: snap: Estimated annual value of $1,800 (roughly $150/month × 12) contradicts the program's stated estimated_annual_value range of $1,200–$9,000 minimum; at this income level, the estimate should be within or above that floor, and $1,800 is implausibly low for a household of 3 well below the gross limit.
- Judge failure: oregon-eitc: Federal credit calculation is wrong: at $35,000 income with one child, the credit should be $4,328 minus 15.98% of $11,650 = $3,471, not $2,466; 9% of $3,471 is about $312, not $222.
- Judge failure: school-meals: Reasoning does not affirmatively apply the program's income eligibility test (185% FPL for 3-person household = $50,542; actual income $35,000 qualifies) or verify Oregon residence, instead offering only vague hedged language about 'likely qualifies' without citing the actual threshold comparison.
- Judge failure: sun-service-system: Reasoning does not address the geographic requirement (must reside in Multnomah County); household zip 97206 is in Portland/Multnomah, but the determination never verifies this critical eligibility criterion.
- Judge failure: advsd: Household is in zip code 97206 (Portland), but program requires residence in Multnomah County only; the determination does not verify or address the residency requirement.
- Judge failure: summer-ebt: The reasoning does not verify that household income of $35,000 is at or below 185% FPL for a 3-person household ($50,542 threshold), which is required for eligibility; it also does not confirm the child is school-aged (only that child is age 9, which is plausibly school-aged but not explicitly stated).
- Unjudged: 1

#### cliff-snap-under (run 3)

- Judge failure: school-meals: Reasoning fails to show the actual income-to-FPL calculation required by the program definition (185% FPL limit for 3-person household = $50,542; applicant income $35,000 is well below this); states 'income is near the free threshold' which contradicts the household facts.
- Judge failure: sun-service-system: Household zip code 97206 is in Portland/Multnomah County per reference tables, but program requires residence in Multnomah County and the reasoning does not verify the critical requirement that the child attends or lives near a SUN school.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively verify income eligibility against the 200% FPL limit ($54,640 for 3-person household); household income of $35,000 is under the limit, but the determination provides no income calculation or reference to FPL tables to support the eligibility finding.
- Judge failure: summer-ebt: The reasoning does not affirmatively establish that the household meets the 185% FPL income threshold required for Oregon Summer EBT eligibility.
- Unjudged: 4

### cliff-snap-over

#### cliff-snap-over (run 1)

- Judge failure: ohp: Reasoning contradicts program definition: Oregon Health Plan evaluates children at 305% FPL, not a separate adult threshold, and household income must meet the applicable limit for the entire household, not individual family members.
- Judge failure: erdc: Monthly income of $3,000 contradicts the stated annual income of $36,000 (which is $3,000/month), but the reasoning fails to verify eligibility against the 200% FPL income limit of $54,640 for a family of 3, which the household does meet; however, the core error is using an incorrect monthly income figure without establishing it from the annual income provided.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify income against the actual 200% FPL limit ($54,640 for 3-person household); $36,000 qualifies but the determination does not show this calculation and instead relies on an unverified assumption about SNAP/OHP enrollment not stated in the intake.
- Unjudged: 1

#### cliff-snap-over (run 2)

- Judge failure: ohp: The reasoning misapplies the income limit by treating adult and child limits as separate thresholds rather than applying the most restrictive limit (138% FPL for adults) to the entire household.
- Judge failure: trimet-low-income-fare: Reasoning states 'adult qualifies' but household has only 1 child (age 9); no adult age or identity is specified in intake, making it impossible to verify the age requirement (18-64) or confirm eligibility for an unidentified household member.
- Unjudged: 1

#### cliff-snap-over (run 3)

- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies for 50% discount tier ($18,455–$36,908), but household income of $36,000 falls within that range only by omitting the upper bound; the stated condition should be verified against the reference table, which lists '$18,455 to $36,908'—$36,000 is within this range, so the tier assignment is correct, but the reasoning does not address the income-basis requirement (60% SMI) or confirm the household meets that ceiling ($65,142 for 3-person household), creating ambiguity about which eligibility criterion was actually applied.
- Judge failure: school-meals: Program eligibility is 185% FPL ($50,642 for 3-person household); reasoning incorrectly applies reduced-price meal thresholds (130%/185%) rather than the program's actual 185% ceiling, and mischaracterizes the household as ineligible at the free level.
- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97206 is in Portland/Multnomah, but the reasoning never confirms the must_reside_in requirement was checked.
- Judge failure: trimet-low-income-fare: Reasoning states applicant qualifies for Honored Citizen fare but does not verify income against the 200% FPL limit (3-person household: $54,640), nor does it confirm residency in Multnomah County, nor does it establish enrollment in one of the listed assistance programs that would satisfy income verification without documents.
- Judge failure: pdx-parks-access-discount: Reasoning does not affirmatively confirm that the household's zip code 97206 is in Portland or that income $36,000 meets the program's family-of-3 guideline of up to $58,000.
- Unjudged: 3

### cliff-ohp-under

#### cliff-ohp-under (run 1)

- Judge failure: lifeline: Reasoning states income is $250 over the limit, but 135% of 2026 FPL for 1-person is $21,546; household income of $21,800 exceeds this by $254, which is consistent with the stated amount. However, the determination marks eligible: true while counting estimated_annual_value: 0 and stating 'no value is counted,' which contradicts an affirmative eligibility finding—the program provides a monthly benefit, so if eligible the value should be populated or the eligibility should be conditional/false pending verification.
- Judge failure: trimet-low-income-fare: Reasoning does not verify income against the 200% FPL limit ($31,920 for 1-person household); applicant's $21,800 income is eligible but the determination fails to show this calculation.
- Unjudged: 1

#### cliff-ohp-under (run 2)

- Judge failure: ohp: The reasoning does not calculate or reference the actual 138% FPL adult income limit ($22,025 for 1-person household in 2026), making the "about 1%" claim unverifiable and the eligibility determination itself unsubstantiated.
- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97214 is Portland (passes) but reasoning never affirms the must_reside_in requirement was checked.
- Judge failure: lifeline: The reasoning states income is '$254 over the 135% FPL limit,' but $21,800 is well below 135% of $15,960 ($21,546), making the applicant income-eligible without needing SNAP/OHP enrollment.

### cliff-ohp-over

#### cliff-ohp-over (run 1)

- Judge failure: lifeline: Income is $22,300, which is below 135% FPL ($21,546 for 1-person household), so the applicant qualifies on income alone without requiring SNAP enrollment.

#### cliff-ohp-over (run 2)

- Judge failure: lifeline: Household income of $22,300 exceeds 135% FPL limit ($21,546 for 1-person), so income-based eligibility fails; reasoning acknowledges this but then marks eligible=true without confirming actual SNAP/qualifying program enrollment.
- Judge failure: trimet-low-income-fare: Reasoning states applicant qualifies by income and residency, but does not verify age 18–64 requirement; program limits eligibility to ages 18–64, and intake contains no age field, making the confidence and eligibility determination unverifiable rather than affirmatively qualified.

#### cliff-ohp-over (run 3)

- Judge failure: lifeline: Reasoning asserts SNAP enrollment as a qualifying path but the intake shows no SNAP enrollment; the determination cannot rely on a hypothetical future enrollment to establish current eligibility.
- Judge failure: pdx-parks-access-discount: Reasoning claims 75% discount saves $80 on a $106 pass, but 75% off $106 is $79.50, and the program example states 75% off applies to a $200 youth camp (saving $150), not a $106 community center pass (which is listed at 50% off, saving $53).

### zip-gresham

#### zip-gresham (run 1)

- Dollar violation: school-meals: $3000 outside [$1000–$2500]
- Judge failure: oregon-eitc: The phase-out calculation is incorrect: $40,000 income is $16,650 over the $23,350 phase-out start, but 21.06% of $16,650 is $3,508, not subtracted correctly in the federal credit computation shown.
- Judge failure: wic: Determination does not affirmatively establish that household meets WIC's other_requirements (pregnant, postpartum, breastfeeding, OR child under 5); while a 4-year-old is present, the reasoning should explicitly confirm this satisfies the requirement, and income eligibility against 185% FPL for 4-person household ($60,900) was not verified in the reasoning.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County; program requires residence in Multnomah County.
- Judge failure: trimet-low-income-fare: Zip code 97030 (Troutdale) is in Clackamas County, not Multnomah County, but program requires residence in Multnomah County only.
- Judge failure: summer-ebt: The household has 2 school-aged children (ages 7 and 4), not 1; the benefit should be $240, not $120.
- Unjudged: 2

#### zip-gresham (run 2)

- Judge failure: oregon-eitc: Income calculation error: phase-out should be applied to $40,000 minus $23,350 = $16,650, but the federal credit computation ($7,152 - 21.06% × $16,650 = $3,646) is arithmetically incorrect; 21.06% of $16,650 = $3,506, yielding ~$3,646 federal and ~$328 Oregon, which happens to match the stated amount but the intermediate step contradicts standard rounding and the program's example methodology.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County; program requires residence in Multnomah, but reasoning does not address this geographic disqualifier.
- Judge failure: advsd: Household zip code 97030 is not in Multnomah County (the required jurisdiction for advsd), and the determination does not address this residency requirement.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County (zip 97030 is in Clackamas County, not Multnomah), which is a required eligibility criterion.
- Judge failure: summer-ebt: Reasoning states 'one school-aged child' but household has two children ages 4 and 7; only the 7-year-old qualifies as school-aged, making the benefit value correct at $120, but the reasoning mischaracterizes the household composition.
- Unjudged: 2

#### zip-gresham (run 3)

- Judge failure: snap: Estimated annual benefit of $2,400 contradicts stated monthly estimate of $200 ($2,400/year), which is inconsistent with the program's stated range ($1,200–$9,000 median $3,000) and the reasoning provided.
- Judge failure: oregon-eitc: Federal credit calculation is incorrect: $7,152 - (21.06% × $16,650) = $7,152 - $3,505 = $3,647 is correct, but 9% of $3,647 = $328 is correct only if rounding down from $328.23; the real error is that the reasoning omits that income $40,000 exceeds the phase-out start $23,350, placing this household in phase-out, yet states the federal credit as $3,646 without showing the subtraction, making the intermediate step unverifiable.
- Judge failure: wic: Reasoning fails to verify income eligibility against the 185% FPL limit ($61,050 for 4-person household); $40,000 income is eligible but was never checked.
- Judge failure: school-meals: Reasoning does not explain the income calculation against 185% FPL threshold or show the actual limit for a 4-person household.
- Judge failure: sun-service-system: Determination does not verify residency in Multnomah County; zip code 97030 is in Clackamas County, not Multnomah County, contradicting the program's must_reside_in requirement.
- Judge failure: trimet-low-income-fare: Determination does not verify residency in Multnomah County, which is a required eligibility criterion; zip code 97030 (Troutdale) is in Clackamas County, not Multnomah County.
- Judge failure: summer-ebt: Reasoning states 'one school-aged child gives one $120 payment' but household has two children ages 4 and 7; only the 7-year-old is school-aged, making the $120 value correct, but the reasoning contradicts the household facts by implying only one school-aged child exists when two children are listed.
- Unjudged: 1

### rent-increase-9pct

#### rent-increase-9pct (run 1)

- Judge failure: ohp: Reasoning applies adult and child FPL limits separately, but OHP eligibility determination must evaluate the entire household against a single combined threshold; the program definition does not specify household-level income limits by category.
- Judge failure: nw-natural-bill-discount: Reasoning cites Oregon benefit schedule tier ($18,455–$36,908 for 50% discount) but household income of $26,000 falls into the correct tier; however, the reasoning fails to verify the mandatory income ceiling of 60% Oregon SMI ($52,734 for 2-person household), which the household meets, and does not confirm NW Natural customer status before awarding eligibility.
- Judge failure: transportation-wallet: Reasoning does not affirmatively address the zip code requirement; 97202 is in Portland so residency is met, but the determination lacks explicit verification of location eligibility.
- Judge failure: lifeline: Reasoning asserts household qualifies 'through SNAP or OHP enrollment' but intake contains no data confirming enrollment in any qualifying program.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify that zip code 97202 is in Multnomah County (the must_reside_in requirement), and does not verify Oregon residency as required by the program.
- Unjudged: 2

#### rent-increase-9pct (run 2)

- Judge failure: ohp: The reasoning incorrectly applies a 138% FPL threshold to adults; OHP's program definition states adults are eligible at 138% FPL but the income_max_pct_fpl is 200%, and the reasoning does not clarify which standard applies or reconcile the apparent conflict.
- Judge failure: erdc: Reasoning states income falls in '$0–$1,803' or '$1,804–$2,704' band, but $2,167/month ($26,000/year) actually falls in the '$1,804–$2,704.99' band; more critically, eligibility determination does not verify the applicant meets the core requirement of employment (part-time employment may not satisfy 'employment_required': true, which typically requires full-time or meets minimum hour thresholds not stated in intake).
- Judge failure: oregon-eitc: The phase-out calculation incorrectly applies the 15.98% rate; at $26,000 income with one child, the phase-in rate (34%) applies because income is still below the phase-out start ($23,350 applies only when income exceeds it, and $26,000 is in the phase-in region up to $12,730 threshold).
- Judge failure: transportation-wallet: Income threshold calculation contradicts reference tables: $26,000 annual income exceeds 200% FPL limit of $43,280 for a 2-person household, making the applicant ineligible by the stated program rule.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively verify residency in Multnomah County; zip code 97202 is Portland (hence Multnomah), but the determination does not state this fact, only hedges on age without addressing the explicit residency requirement.
- Judge failure: summer-ebt: Reasoning asserts household may qualify automatically via SNAP/OHP enrollment, but intake provides no evidence of either; the determination cannot affirmatively establish the automatic pathway required by the program.

#### rent-increase-9pct (run 3)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: ohp: The reasoning attributes a 138% FPL threshold to 'adults' and 305% FPL to 'children,' but OHP's program definition states these are category-specific limits (Adults: 138% FPL, Children: 305% FPL), not household-composition rules; for a 2-person household with 1 child, the applicable limit is 305% FPL for the child (up to $65,852), but the adult's eligibility at 138% FPL is not properly tied to the 2-person FPL baseline of $21,640 (138% = $29,863), and the reasoning conflates individual category limits without clearly establishing which household member qualifies under which limit.
- Judge failure: trimet-low-income-fare: Program requires applicant age 18–64, but household includes a 10-year-old child and no adult age is provided; reasoning does not address the age eligibility requirement or verify an adult applicant exists.
- Judge failure: summer-ebt: Reasoning asserts child qualifies by income for free/reduced meals without verifying household income against 185% FPL threshold; $26,000 annual income for 2-person household exceeds 185% FPL limit of $40,086.
- Unjudged: 2

### eviction-notice

#### eviction-notice (run 1)

- Judge failure: oregon-eitc: Federal credit calculation is incorrect: at $32,000 income with one child, the credit should be in the phase-out range, computed as $4,328 minus 15.98% of ($32,000 - $23,350) = $4,328 - $1,370.46 = $2,957.54, not $2,946; Oregon credit at 9% would be ~$266, not $265 (rounding acceptable, but the stated federal intermediate value $2,946 contradicts the reference table computation).
- Judge failure: pdx-water-fa: Reasoning states 'renters need landlord verification' as a requirement, but program definition says account holder OR landlord verification, not both; also does not address the received eviction notice fact or whether household meets account holder/verification requirement.
- Judge failure: multco-eviction-prev: Determination does not affirmatively verify income eligibility against the 65% AMI limit ($75,075 for 3-person household); $32,000 income is well below that threshold but reasoning omits this critical calculation.
- Judge failure: summer-ebt: The child is age 6, which is typically pre-K or kindergarten; the program requires school-aged children, and reasoning does not address whether this child actually attends school or qualifies as school-aged under the program's definition.
- Judge failure: pdx-parks-access-discount: The determination does not verify the two required eligibility conditions: (1) residence in Portland (zip 97216 is listed as Portland-eligible, so that checks out), and (2) income at or below the program's guideline of $58,000 for a family of 3 ($32,000 actual income meets this), but the reasoning omits any affirmative income verification statement, only discussing the discount structure and example savings.
- Unjudged: 2

#### eviction-notice (run 2)

- Judge failure: oregon-eitc: The reasoning incorrectly calculates the phase-out: it should be 15.98% of ($32,000 - $23,350) = $8,650, yielding $4,328 - $1,381 = $2,947 federal, then 9% = $265 Oregon; however, the stated calculation '15.98% of $8,650' is correct numerically but the phrasing is ambiguous and the intermediate federal credit ($2,946) rounds inconsistently with the final Oregon amount ($265 from $2,944), creating an internal contradiction in the shown work.
- Judge failure: multco-eviction-prev: Reasoning does not affirmatively demonstrate that household income of $32,000 meets the 65% AMI threshold of $75,075 for a 3-person household, nor does it address any of the specific eligibility criteria.
- Judge failure: trimet-low-income-fare: Reasoning asserts SNAP or OHP enrollment 'verifies automatically' but does not confirm the household actually has such enrollment; the intake contains no such data.
- Judge failure: summer-ebt: Determination grants eligibility without verifying that household meets the 185% FPL income limit or that child qualifies through one of the four required pathways (SNAP, TANF, OHP, or school meal program attendance).
- Judge failure: portland-rides-ebike: Determination reports eligibility and estimated_annual_value of 0, but does not explicitly verify income limit or residence in Portland against the reference tables.
- Unjudged: 2

#### eviction-notice (run 3)

- Judge failure: oregon-eitc: The reasoning applies the phase-out calculation when income is still in the phase-in range; at $32,000 with one child, the federal credit should be 34% of $12,730 = $4,328 (maximum), not reduced by phase-out.
- Judge failure: trimet-low-income-fare: Reasoning does not verify the household's county of residence (Multnomah County requirement); zip code 97216 is in Multnomah but the determination never confirms this against the program's must_reside_in requirement.
- Judge failure: summer-ebt: Child age 6 is not school-aged; program explicitly requires school-aged children only and states households with all children younger than school age do not qualify.
- Unjudged: 1

### veteran-renter

#### veteran-renter (run 1)

- Judge failure: ohp: The reasoning states the adult limit is 138% FPL, but the program definition specifies income_max_pct_fpl of 200%, not 138%.
- Judge failure: trimet-low-income-fare: Reasoning does not verify income against the 200% FPL limit; $18,000 annual income for 1-person household must be compared to $31,920 (200% of $15,960 FPL), which it passes, but the determination states only 'income qualifies' without showing this calculation.
- Judge failure: portland-rides-ebike: Income limit not verified: $18,000 annual income must be checked against 60% AMI ceiling of $53,940 for 1-person household; reasoning does not confirm this calculation or state the income check result.
- Unjudged: 1

#### veteran-renter (run 2)

- Judge failure: snap: Reasoning states benefit estimate of roughly $200/month but determination lists estimated_annual_value of $2,400 (which equals $200/month × 12), creating internal consistency; however, the reasoning fails to verify ABAWD work-requirement eligibility—a critical gating factor for able-bodied adults 18-64 without dependents that could render the applicant ineligible within 3 months, yet the determination affirms eligibility with high confidence without resolving this requirement.
- Judge failure: ohp: The reasoning cites 138% FPL as the eligibility threshold, but the program definition specifies income_max_pct_fpl of 200%, not 138%; 138% is listed only as a note under 'other_requirements' and does not override the primary income limit.
- Judge failure: pdx-parks-access-discount: Reasoning states '$106 community center pass at 90% off saves about $95' but 90% of $106 is $95.40 in discount, leaving ~$10.60 to pay—not a savings of $95.
- Unjudged: 1

#### veteran-renter (run 3)

- Judge failure: lifeline: The reasoning does not affirmatively confirm income eligibility; it only states 'Income qualifies' without showing the actual calculation against the 135% FPL threshold ($21,546 for a 1-person household), and does not verify the applicant meets either the income test OR a qualifying program enrollment (veteran status alone does not substitute for Veterans Pension program enrollment per the program definition).
- Judge failure: pdx-parks-access-discount: The reasoning applies a 90% discount tier but then estimates savings at 50% off, creating an internal contradiction in the discount level applied.
- Unjudged: 1

### senior-renter

#### senior-renter (run 1)

- Judge failure: snap: Reasoning states benefit is 'below the max of $298/month' but $298 is the maximum monthly allotment for a 1-person household, not a threshold to be below; the estimated annual value of $1800 ($150/month) is internally consistent, but the phrasing mischaracterizes the benefit schedule.
- Judge failure: trimet-low-income-fare: Reasoning does not address the household's actual age (unknown from intake) and incorrectly suggests eligibility without verifying income against the 200% FPL limit ($31,920 for 1-person household); household income of $19,000 is within limit, but the reasoning fails to perform this verification and instead hinges on an unverified age assumption.
- Judge failure: pdx-parks-access-discount: Reasoning claims 90% discount applied to $106 pass saves $95, but 90% of $106 is $95.40 in savings (or $10.60 cost), not a reasonable estimate for the median 50% discount tier cited.
- Unjudged: 1

#### senior-renter (run 2)

- Judge failure: trimet-low-income-fare: The reasoning does not verify income eligibility; it assumes qualification by income without checking that $19,000 ≤ 200% FPL ($31,920 for 1-person household), and incorrectly conflates the age range (18–64) with a seniors-65+ pathway that the program describes separately but does not apply to this household.

#### senior-renter (run 3)

- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies for 50% discount tier ($18,455-$36,908), but household income of $19,000 falls in the 85% discount tier ($18,454 or less) per the Oregon benefit schedule.
- Judge failure: trimet-low-income-fare: Reasoning does not address the household's actual age (unknown from intake) and incorrectly implies a senior qualifies for 'reduced fare for low-income riders' when the program's own definition states seniors 65+ qualify separately under different rules, not under this program's income-based eligibility.

### pregnant-household

#### pregnant-household (run 1)

- Judge failure: pdx-water-fa: Reasoning states renters need landlord verification, but program requires applicant be account holder OR have landlord verification—this doesn't exclude renters who are account holders; the reasoning incorrectly suggests renters cannot qualify without landlord verification.
- Judge failure: transportation-wallet: Reasoning does not address the income limit calculation; program specifies income_max_pct_fpl of 200, requiring comparison to 2-person FPL limit of $21,640 (200% = $43,280), and $35,000 qualifies, but the determination provides no shown work for this required step.
- Judge failure: lifeline: Reasoning contradicts the program definition: Lifeline eligibility is 'EITHER/OR' (income at or below 135% FPL OR enrolled in qualifying program), not dependent on future enrollment; this household's $35,000 income against 2-person FPL of $21,640 equals 161.6% FPL, which fails the income test, but the determination should address actual qualifying program enrollment status, not speculate about future enrollment.

#### pregnant-household (run 2)

- Unjudged: 3

#### pregnant-household (run 3)

- Unjudged: 1

### unhoused

#### unhoused (run 1)

- Judge failure: oregon-eitc: Determination requires earned income but intake shows unemployment status; reasoning does not address the program's requirement that employment_required: true or explain why $6,000 income qualifies as earned income given unemployed status.
- Judge failure: pdx-water-fa: The determination assigns $0 annual value and implies ineligibility pending housing, but the program definition does not require current housing status or water account for eligibility determination; it requires 'account holder OR have landlord verification' (a separate account/verification requirement), not current residency.
- Judge failure: liheap-energy-trust: Reasoning states 'assistance is paid to a utility, so it requires a utility bill' but household is unhoused with no utility account; this contradicts the program definition and facts.
- Judge failure: lifeline: Estimated annual value of $231 contradicts the program's stated range (min $111, max $411, median $111) and the benefit schedule ($9.25/month = $111/year for non-Tribal lands).
- Judge failure: trimet-low-income-fare: Program requires residence in Multnomah County but only specifies 'must_reside_in: [multnomah]'; intake shows zip 97204 (Portland), which is in Multnomah County, so residency is satisfied, BUT the determination does not verify the applicant's age (program requires 18–64 and intake has no age field), making eligibility unverifiable on a mandatory requirement.
- Unjudged: 1

#### unhoused (run 2)

- Dollar violation: liheap-energy-trust: $0 outside [$300–$2000]
- Judge failure: snap: Reasoning states income is '$500/mo' but household annual income is $6,000, which is $500/mo average—this is consistent, but the reasoning then claims 'benefit is near the maximum' when the program states benefit shrinks as income rises and should be estimated 'at the low end' for households above poverty level; $6,000 annual income (~$375/mo net after 30%) does not support a $3,300 annual benefit estimate ($275/mo), which is near the $298 maximum allotment.
- Judge failure: inclusionary-housing: Reasoning states applicant is unhoused, but program requires must_be_renter: true, which contradicts the household fact of housing_status: unhoused.
- Judge failure: trimet-low-income-fare: Reasoning states "Being on SNAP or OHP also qualifies automatically" but the program definition lists these as income verification alternatives, not standalone eligibility criteria independent of income limits.
- Judge failure: pdx-parks-access-discount: The reasoning proposes a 90% discount level but provides no justification for why this household qualifies for 'the greatest financial need' tier rather than a lower discount level.

#### unhoused (run 3)

- Judge failure: oregon-eitc: Reasoning states employment_required is met, but household is unemployed with no earned income, triggering the 'unknown' logic requiring earned income verification.
- Judge failure: pdx-water-fa: Reasoning assigns estimated_annual_value of 0, contradicting program's min/max/median range of $200–$800; value should reflect assistance amount if eligible, not housing status.
- Judge failure: portland-rides-ebike: Reasoning does not address whether household income of $6,000 is at or below 60% AMI limit of $53,940 for 1-person household, nor whether applicant is age 18+, nor whether zip code 97204 is in Portland (all required for eligibility).

### kids-credit-no-income

#### kids-credit-no-income (run 1)

- Dollar violation: school-meals: $0 outside [$1000–$2500]
- Dollar violation: inclusionary-housing: $0 outside [$3000–$24000]
- Judge failure: school-meals: The program requires children under 18 (satisfied), but the reasoning contradicts the eligibility determination by stating 'there is no current benefit' due to age, yet marks eligible as true.
- Judge failure: sun-service-system: The program requires children to attend or live near a SUN school; reasoning does not establish this requirement is met, only speculates about future enrollment.
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but household annual income is $0, which is at or below 135% FPL ($36,882 for 3-person); however, the determination does not verify enrollment in a qualifying program (SNAP, Medicaid/OHP, SSI, etc.), which the program requires as an alternative path, and the intake provides no evidence of such enrollment.
- Judge failure: trimet-low-income-fare: Reasoning assumes adult household member is 18-64 and eligible for the program, but intake provides no age data for the adult; program requires individual applicant to be 18-64, not just household composition. The determination cannot affirmatively confirm the primary applicant meets the age requirement.
- Judge failure: pdx-parks-access-discount: The reasoning applies a 90% discount ($200 camp → $20) but provides no justification for why this household qualifies for 'the highest discount level, for the greatest financial need' rather than a lower tier.

#### kids-credit-no-income (run 2)

- Judge failure: sun-service-system: Program requires child must attend or live near a SUN school; reasoning does not verify this requirement is met, only hedges it as 'confirm nearby SUN school.'
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but household annual income is $0, which is at 0% FPL (well below the 135% FPL threshold of $36,882), making this technically correct but the phrasing is misleading; more critically, the reasoning assumes future SNAP/OHP enrollment without evidence from intake that qualifies this claim as a basis for current eligibility.
- Judge failure: trimet-low-income-fare: Reasoning asserts income qualifies and mentions SNAP/OHP enrollment, but intake shows $0 annual income and provides no evidence of SNAP, OHP, TANF, WIC, LIHEAP, free/reduced lunch, or HUD voucher enrollment.
- Judge failure: pdx-parks-access-discount: Reasoning assigns 90% discount (highest tier for 'greatest financial need') without explanation of how that tier was determined; program allows residents to 'choose their own discount level' and provides no eligibility criteria for assigning a specific tier.

#### kids-credit-no-income (run 3)

- Judge failure: school-meals: Program definition requires children under 18 and household has two children ages 1 and 3; reasoning contradicts eligibility by claiming benefit unavailable until school enrollment, which is not a criterion in the program definition.
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but household annual income is $0, which is at 0% FPL (well below 135% FPL ceiling of $36,882 for 3-person household); reasoning does not affirmatively establish or reference any qualifying program enrollment (SNAP, Medicaid/OHP, SSI, etc.) required as the alternative path to eligibility.
- Judge failure: trimet-low-income-fare: The determination claims the household qualifies by income and SNAP/OHP enrollment, but the intake provides no evidence of either SNAP, OHP, or any other verification method, and states annual income as $0 without documenting enrollment status.
- Judge failure: pdx-parks-access-discount: The reasoning contradicts the program's benefit schedule: it states a 90% discount was chosen, but then calculates $200 × 10% = $20, which is correct for 90% off. However, the program definition explicitly states the 90% discount is 'for the greatest financial need,' and the reasoning provides no basis for establishing that this household qualifies for the highest tier rather than a lower one. The determination should either justify why 90% applies or use a defensible discount level (25%, 50%, or 75%) with corresponding math.
