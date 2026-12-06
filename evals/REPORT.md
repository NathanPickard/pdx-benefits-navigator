# Eval Report

- Date: 2026-12-05T00:06:34.171Z
- Eligibility model: claude-sonnet-5-5
- Effort: low
- Judge model: claude-haiku-4-5-20251001
- Git SHA: 9a87ec7
- Runs per case: 3
- Cases: 15

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 1.00 | 1.00 | 1.00 | 100% | 50% | 84% |  |
| maria (run 2) | 1.00 | 1.00 | 1.00 | 100% | 50% | 80% |  |
| maria (run 3) | 1.00 | 1.00 | 1.00 | 100% | 50% | 79% |  |
| james (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 82% |  |
| james (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 72% |  |
| james (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 88% |  |
| rose (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 71% |  |
| rose (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| rose (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| cliff-snap-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 78% | unstable |
| cliff-snap-under (run 2) | 0.97 | 0.94 | 1.00 | 100% | 100% | 89% | unstable |
| cliff-snap-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 88% | unstable |
| cliff-snap-over (run 1) | 0.97 | 0.94 | 1.00 | 100% | — | 76% | unstable |
| cliff-snap-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 79% | unstable |
| cliff-snap-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 82% | unstable |
| cliff-ohp-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 81% |  |
| cliff-ohp-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 81% |  |
| cliff-ohp-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 80% |  |
| cliff-ohp-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| zip-gresham (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 60% |  |
| zip-gresham (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| zip-gresham (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 67% |  |
| rent-increase-9pct (run 1) | 1.00 | 1.00 | 1.00 | 95% | — | 79% |  |
| rent-increase-9pct (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 84% |  |
| rent-increase-9pct (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 79% |  |
| eviction-notice (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 95% | unstable |
| eviction-notice (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 94% | unstable |
| eviction-notice (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 95% | unstable |
| veteran-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| veteran-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| veteran-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| senior-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| senior-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| senior-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 73% |  |
| pregnant-household | — | — | — | — | — | — | pregnant-household: The analysis came back incomplete — please try again. |
| unhoused (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 87% | unstable |
| unhoused (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 70% | unstable |
| unhoused (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 73% | unstable |
| kids-credit-no-income (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 85% |  |
| kids-credit-no-income (run 2) | 1.00 | 1.00 | 1.00 | 95% | 100% | 95% |  |
| kids-credit-no-income (run 3) | 1.00 | 1.00 | 1.00 | 95% | 100% | 80% |  |
| Aggregate | 1.00 | 1.00 | 1.00 | 100% | 88% | 82% |  |

## Speed and tokens

Analysis requests only, retries included. The judge is not counted, and neither are analyses that failed.

| case | seconds | requests | input | cache write | cache read | output |
| --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 73.5 | 1 | 220 | 0 | 31810 | 12344 |
| maria (run 2) | 45.7 | 1 | 220 | 0 | 31810 | 8632 |
| maria (run 3) | 61.8 | 1 | 220 | 0 | 31810 | 10732 |
| james (run 1) | 64.5 | 1 | 189 | 0 | 31810 | 10992 |
| james (run 2) | 62.0 | 1 | 189 | 0 | 31810 | 10819 |
| james (run 3) | 65.9 | 1 | 189 | 0 | 31810 | 11404 |
| rose (run 1) | 69.2 | 1 | 175 | 0 | 31810 | 11912 |
| rose (run 2) | 80.7 | 1 | 175 | 0 | 31810 | 13332 |
| rose (run 3) | 71.9 | 1 | 175 | 0 | 31810 | 12324 |
| cliff-snap-under (run 1) | 73.3 | 1 | 198 | 0 | 31810 | 12131 |
| cliff-snap-under (run 2) | 71.3 | 1 | 198 | 0 | 31810 | 11544 |
| cliff-snap-under (run 3) | 62.0 | 1 | 198 | 0 | 31810 | 10420 |
| cliff-snap-over (run 1) | 80.6 | 1 | 198 | 0 | 31810 | 13447 |
| cliff-snap-over (run 2) | 72.7 | 1 | 198 | 0 | 31810 | 12345 |
| cliff-snap-over (run 3) | 63.3 | 1 | 198 | 0 | 31810 | 10854 |
| cliff-ohp-under (run 1) | 64.0 | 1 | 192 | 0 | 31810 | 10568 |
| cliff-ohp-under (run 2) | 60.7 | 1 | 192 | 0 | 31810 | 10428 |
| cliff-ohp-under (run 3) | 70.7 | 1 | 192 | 0 | 31810 | 11458 |
| cliff-ohp-over (run 1) | 70.4 | 1 | 192 | 0 | 31810 | 11795 |
| cliff-ohp-over (run 2) | 62.9 | 1 | 192 | 0 | 31810 | 10724 |
| cliff-ohp-over (run 3) | 60.3 | 1 | 192 | 0 | 31810 | 10226 |
| zip-gresham (run 1) | 73.6 | 1 | 220 | 0 | 31810 | 12333 |
| zip-gresham (run 2) | 73.4 | 1 | 220 | 0 | 31810 | 12355 |
| zip-gresham (run 3) | 64.7 | 1 | 220 | 0 | 31810 | 10828 |
| rent-increase-9pct (run 1) | 50.6 | 1 | 216 | 0 | 31810 | 9050 |
| rent-increase-9pct (run 2) | 60.3 | 1 | 216 | 0 | 31810 | 10638 |
| rent-increase-9pct (run 3) | 62.5 | 1 | 216 | 0 | 31810 | 10974 |
| eviction-notice (run 1) | 81.2 | 1 | 198 | 0 | 31810 | 13470 |
| eviction-notice (run 2) | 84.0 | 1 | 198 | 0 | 31810 | 13654 |
| eviction-notice (run 3) | 1423.3 | 2 | 396 | 31810 | 31810 | 11484 |
| veteran-renter (run 1) | 43.9 | 1 | 192 | 0 | 31810 | 7983 |
| veteran-renter (run 2) | 38.5 | 1 | 192 | 0 | 31810 | 7408 |
| veteran-renter (run 3) | 39.4 | 1 | 192 | 0 | 31810 | 7579 |
| senior-renter (run 1) | 55.8 | 1 | 189 | 0 | 31810 | 9751 |
| senior-renter (run 2) | 61.8 | 1 | 189 | 0 | 31810 | 10890 |
| senior-renter (run 3) | 66.2 | 1 | 189 | 0 | 31810 | 10944 |
| unhoused (run 1) | 62.7 | 1 | 193 | 31810 | 0 | 10652 |
| unhoused (run 2) | 39.4 | 1 | 193 | 0 | 31810 | 7374 |
| unhoused (run 3) | 38.4 | 1 | 193 | 0 | 31810 | 7241 |
| kids-credit-no-income (run 1) | 70.0 | 1 | 200 | 0 | 31810 | 11704 |
| kids-credit-no-income (run 2) | 71.6 | 1 | 200 | 0 | 31810 | 12126 |
| kids-credit-no-income (run 3) | 77.0 | 1 | 200 | 0 | 31810 | 12947 |
| Mean | 96.3 | 1.02 | 203 | 1515 | 31053 | 10948 |

## Failures

### maria

#### maria (run 1)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Reasoning contradicts program definition: OHP eligibility criteria do not distinguish between adult and child income thresholds applied separately to household members; income is evaluated for the whole household against applicable FPL limits, not by applying different thresholds to different household members.
- Judge failure: school-meals: Reasoning contradicts program definition: program requires 185% FPL eligibility (which household meets at ~145% FPL), but reasoning incorrectly states 130% is the 'free-meal cutoff' and concludes 'reduced-price' eligibility, conflating this program with NSLP free/reduced tiers that are not part of this program's definition.
- Judge failure: summer-ebt: Determination does not verify income eligibility against 185% FPL threshold ($61,050 for 4-person household); reasoning omits required income check.
- Unjudged: 1

#### maria (run 2)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Reasoning contradicts program definition: Oregon Health Plan covers children at 305% FPL ($100,710 for 4-person household) and adults at 138% FPL ($45,540), but this household's $48,000 income exceeds the adult limit and the determination must address whether the entire household qualifies under a single eligibility rule, not cherry-pick coverage for children only.
- Judge failure: erdc: Stated monthly countable income of $4,000 contradicts household annual income of $48,000 ($4,000/month = $48,000/year), and the reasoning does not verify income eligibility against the 200% FPL limit ($33,000 × 2 = $66,000 for family of 4), which the household meets.
- Judge failure: nw-natural-bill-discount: Reasoning states income falls in '30% discount tier ($36,909-$55,362)' but program table shows that Oregon income range receives 30% discount, not 'tier'; more critically, the reasoning does not affirmatively verify NW Natural customer status, which is an explicit 'other_requirements' of the program.
- Judge failure: summer-ebt: The reasoning assumes the 5-year-old is school-aged and counts both children, but the program explicitly requires 'Only school-aged children count' and states 'A household whose children are all younger than school age does not qualify.' A 5-year-old is typically not school-aged (school age starts at 6), making only the 8-year-old potentially eligible for a $120 benefit, not $240.

#### maria (run 3)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: The reasoning contradicts the program's income thresholds: at 305% FPL for children (4-person household = $33,000 × 3.05 = $100,650), the household income of $48,000 qualifies the children, but the stated conclusion that parents are 'slightly over' the 138% adult limit is incorrect (138% FPL = $45,540, so parents are only modestly over at $48,000, not 'slightly'), and the reasoning fails to clearly state that the children ARE eligible while only noting parental ineligibility as uncertain.
- Judge failure: nw-natural-bill-discount: Reasoning states a 30% discount tier for income $36,909–$55,362, but the household's $48,000 income falls in Oregon's $36,909–$55,362 band, which offers a 30% discount per the benefit schedule — this is correct; however, the determination does not verify that the household's $48,000 income is at or below 60% SMI ($77,550 for 4-person), which it is, so eligibility is sound, but the discount tier stated matches the program table correctly and reasoning is internally consistent with the program definition.
- Judge failure: lifeline: Reasoning contradicts itself: states 'Income is over the limit' but marks eligible as true; must pick one or explain the SNAP/OHP pathway explicitly as the basis for eligibility.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify the applicant's age falls within the program's required 18–64 range, yet the determination affirms eligibility and advises confirmation of age as if eligibility is already confirmed.
- Unjudged: 1

### james

#### james (run 1)

- Judge failure: lifeline: Reasoning states applicant 'qualifies by income' but household annual income is $0, which is at or below 135% FPL ($21,546 for 1-person), making this technically correct but the reasoning does not affirmatively establish which eligibility pathway was applied—income alone or a qualifying program enrollment (veteran status is noted in intake but reasoning does not cite it).
- Judge failure: trimet-low-income-fare: Reasoning states applicant 'qualifies on income' but household annual income is $0, which is well below the 200% FPL limit of $31,920 for a 1-person household—this is consistent with eligibility, not a contradiction. However, the reasoning then pivots to 'SNAP or OHP enrollment would also verify eligibility automatically' without evidence in the intake that the applicant is enrolled in either program. The intake shows no enrollment status for SNAP, OHP, TANF, WIC, LIHEAP, free/reduced lunch, or HUD vouchers. The reasoning contradicts the intake facts by assuming enrollment in a benefits program not documented in the household data.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the critical requirement that applicant must own and reside in a single-family house and be the account holder for garbage, sewer, stormwater, and water bills — the intake provides no data on housing type, account holder status, or Water Bureau enrollment, making eligibility indeterminate rather than affirmatively true.
- Unjudged: 1

#### james (run 2)

- Judge failure: pdx-water-fa: Reasoning mentions 'highest tier' and references Tier 2 garbage discount eligibility, but does not verify the mandatory requirement that applicant must be account holder OR have landlord verification, which intake does not confirm.
- Judge failure: advsd: Applicant's zip code 97203 is in Portland/Multnomah County, but the program eligibility requires residence in 'multnomah' and the determination does not verify this geographic requirement was checked.
- Judge failure: trimet-low-income-fare: Reasoning states applicant 'qualifies on income' but household annual_income is $0, which is well below the 200% FPL ceiling ($31,920 for 1-person); however, the reasoning does not address that the applicant's age is unknown and the program requires age 18–64, making the age requirement unverified and not automatically satisfied.
- Judge failure: pdx-garbage-discount: Determination does not verify the household meets income limit (annual income $0 must be ≤ $26,950/year for 1-person at 30% AMI) or confirm enrollment in Water Bureau Tier 2 assistance, both required by program rules.
- Judge failure: pdx-parks-access-discount: Reasoning asserts applicant qualifies for 90% discount but provides no factual basis; program allows residents to choose their own discount level—the determination cannot affirmatively assign the highest tier without documented financial need.

#### james (run 3)

- Judge failure: trimet-low-income-fare: Reasoning states income qualifies but household annual income is $0, which meets 200% FPL ($31,920), yet the determination does not address the actual income verification pathway or explain why $0 income satisfies the program requirement without documented SNAP/OHP enrollment.
- Judge failure: pdx-garbage-discount: Reasoning does not address whether household meets any eligibility criteria (homeownership, residency, income limit, Water Bureau Tier 2 enrollment status).
- Unjudged: 1

### rose

#### rose (run 1)

- Judge failure: pdx-water-fa: The reasoning mentions a 'Tier 2 limit of $2,242' and '$2,242/month' which does not appear in the program definition or reference tables; this is an affirmatively contradicted or unsupported claim about the program's tier structure.
- Judge failure: senior-prop-tax-deferral: Determination does not affirmatively establish that household member meets age 62+ requirement; intake has no age field, and reasoning does not address this mandatory eligibility criterion.
- Judge failure: lifeline: Income of $21,600 is below 135% FPL limit ($21,546), so reasoning incorrectly states income is 'slightly above' the limit when it actually satisfies the income route directly.
- Judge failure: trimet-low-income-fare: The reasoning contradicts the program definition: seniors 65+ qualify separately 'without income verification,' but the determination states 'Income qualifies' as the basis, then denies the estimated value pending age verification—when the program explicitly exempts seniors from income verification requirements.
- Judge failure: pdx-garbage-discount: Determination does not verify that household resides in Portland (zip 97266 is eligible, but was not checked in reasoning) and does not verify Water Bureau Tier 2 enrollment status (which is a mandatory requirement, not assumed).

#### rose (run 2)

- Judge failure: nw-natural-bill-discount: Income of $21,600 qualifies for 85% discount tier (≤$18,454), not 50% tier ($18,455–$36,908).
- Judge failure: lifeline: Income of $21,600 is below the 135% FPL threshold of $21,546 ($15,960 × 1.35), contradicting the claim that it is 'a hair over' and that 'the income route fails.'
- Judge failure: trimet-low-income-fare: Applicant age is unknown (intake has no age field); reasoning assumes applicant may be 65+ and eligible under senior pathway, but then applies low-income income test without confirming applicant is 18–64, which is the actual age requirement for the low-income reduced fare program.
- Judge failure: pacific-power-lid: The determination marks eligible: true while reporting estimated_annual_value: 0 and stating Pacific Power service is unconfirmed; per program rules, eligibility cannot be affirmed without confirmation of Pacific Power service.
- Judge failure: pdx-garbage-discount: Reasoning fails to verify that zip code 97266 is within Portland city limits, a must-have eligibility requirement. While 97266 is listed in the reference table as a valid Portland zip code, the determination does not affirmatively confirm residency in Portland before approving eligibility.
- Unjudged: 1

#### rose (run 3)

- Judge failure: lifeline: Income calculation contradicts reference table: $21,600 is well below 135% FPL limit of $21,546 (1-person: $15,960 × 1.35), not $54 above it.
- Judge failure: trimet-low-income-fare: The determination grants eligibility without verifying the applicant meets the age requirement (18–64) or the senior alternative (65+); the intake has no age field, making the conclusion unverifiable and the reasoning circular.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the applicant's residence in Portland (zip 97266 is eligible but not checked in reasoning) or confirm enrollment in Water Bureau Tier 2 assistance (a mandatory requirement), and does not state whether income was checked against the 30% AMI limit ($26,950 for 1-person household).

### cliff-snap-under

#### cliff-snap-under (run 1)

- Judge failure: school-meals: Reasoning invokes a '130% free-meal line' rule of thumb not present in the program definition, which specifies only 185% FPL as the eligibility threshold.
- Judge failure: advsd: Household resides in zip 97206 (Portland), but program requires residence in Multnomah County only; the reasoning does not address the geographic eligibility requirement or verify the household meets it.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively establish that the applicant's income meets the 200% FPL threshold (3-person household limit: $54,640; applicant income $35,000 is under this, so income alone qualifies), but then incorrectly suggests SNAP or OHP enrollment as an alternative path—the program definition states these satisfy income *verification* (documentation), not an alternative eligibility path, and the determination never confirms whether such enrollment exists in the intake.
- Judge failure: summer-ebt: The reasoning does not verify that the household meets the 185% FPL income threshold required for Oregon Summer EBT eligibility.
- Unjudged: 1

#### cliff-snap-under (run 2)

- False positive: oregon-eitc
- Judge failure: oregon-eitc: Household annual income ($35,000) exceeds Oregon EITC income limit ($30,000); applicant is ineligible.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County; zip code 97206 is in Portland/Multnomah, but the determination provides no explicit confirmation of this required geographic eligibility criterion.
- Unjudged: 2

#### cliff-snap-under (run 3)

- Judge failure: erdc: Monthly income calculation ($2,917) does not match the stated annual income of $35,000 (which equals ~$2,917/month), but the reasoning fails to verify the household's income against the 200% FPL eligibility ceiling for newly qualifying families.
- Judge failure: transportation-wallet: Reasoning does not affirmatively establish income eligibility; states only that 'access requires referral' without confirming the household meets the 200% FPL income limit ($54,640 for 3-person household).
- Unjudged: 3

### cliff-snap-over

#### cliff-snap-over (run 1)

- False positive: oregon-eitc
- Judge failure: oregon-eitc: Household annual income ($36,000) exceeds the program's stated income_max_annual limit ($30,000), making applicant ineligible regardless of federal EITC status.
- Judge failure: nw-natural-bill-discount: The reasoning states income falls in the 50% discount tier ($18,455–$36,908), but the household's $36,000 annual income actually falls in the 30% tier ($36,909–$55,362) per the Oregon benefit schedule, or is at the boundary and requires clarification of which tier applies.
- Judge failure: advsd: The determination does not verify residency in Multnomah County (required), and the program definition does not support eligibility for a household with no seniors, disabilities, or veterans for direct services beyond information & referral.
- Judge failure: summer-ebt: Reasoning does not verify income eligibility; $36,000 annual income for 3-person household exceeds 185% FPL limit of $50,542 by $14,458, contradicting the eligibility determination.
- Unjudged: 3

#### cliff-snap-over (run 2)

- Judge failure: ohp: Reasoning contradicts program definition: OHP eligibility requires children to meet 305% FPL, not 138% FPL adult limit; the child's income segment must be evaluated separately against 305% FPL ceiling.
- Judge failure: nw-natural-bill-discount: Reasoning states income falls in '50% discount tier ($18,455-$36,908)' but household income of $36,000 falls in the Oregon tier '$36,909 to $55,362' (30% discount), not the 50% tier.
- Judge failure: school-meals: Reasoning contradicts the program definition: eligibility requires 185% FPL maximum, not 130% FPL for free meals or 132% FPL for reduced-price meals.
- Judge failure: summer-ebt: Reasoning does not verify income eligibility against the 185% FPL threshold required by the program.

#### cliff-snap-over (run 3)

- Judge failure: nw-natural-bill-discount: Household income of $36,000 falls in the Oregon 30% discount band ($36,909–$55,362), not the 50% band ($18,455–$36,908); $36,000 is below $36,909 by only $909, placing it in the 50% band, but the reasoning incorrectly states it falls in the 50% band when it actually qualifies for 50%, not 30%.
- Judge failure: school-meals: Reasoning provides no calculation or citation of income limit; cannot verify the eligibility determination against the 185% FPL threshold.
- Judge failure: sun-service-system: Household zip code 97206 is in Portland/Multnomah County, but the program requires residence in Multnomah County and the child must attend or live near a SUN school—neither the school attendance nor SUN-school eligibility was verified in the reasoning, making the affirmative eligibility determination premature.
- Unjudged: 2

### cliff-ohp-under

#### cliff-ohp-under (run 1)

- Judge failure: advsd: Household is in zip 97214 (Portland), but program requires residence in Multnomah County only; the determination does not verify county residency beyond zip code, which is necessary but insufficient.
- Judge failure: lifeline: Reasoning contradicts the household facts: the determination states income is 'just over 135% FPL' but $21,800 is well below 135% of FPL for a 1-person household ($21,546), making the applicant income-eligible without requiring SNAP or OHP enrollment.
- Unjudged: 2

#### cliff-ohp-under (run 2)

- Judge failure: oregon-eitc: Reasoning attributes a requirement (age 25-64) to the program that is not listed in the eligibility criteria provided.
- Judge failure: nw-natural-bill-discount: Reasoning states the household is in the 50% discount tier, but $21,800 annual income falls in the 85% discount tier ($18,454 or less) for Oregon per the benefit schedule, contradicting the stated tier.
- Judge failure: lifeline: Income of $21,800 is below the 135% FPL limit of $21,546 for a 1-person household; the reasoning incorrectly states income is over the limit.

#### cliff-ohp-under (run 3)

- Judge failure: ohp: The reasoning cites 138% FPL as the limit, but the program definition states 'income_max_pct_fpl: 200' with 'Adults: 138% FPL' listed only as an 'other_requirement' note; the operative limit for eligibility calculation should be 200% FPL, not 138% FPL.
- Judge failure: nw-natural-bill-discount: Reasoning states '50% tier' but program benefit_schedule shows 50% discount applies to Oregon income $18,455–$36,908; applicant's $21,800 income falls in that range, so the reference is correct, but the reasoning should specify the discount percentage (50%) not call it a 'tier' — however, the core error is that reasoning does not affirmatively confirm the applicant meets the 60% SMI income ceiling ($40,326 for 1-person household in Oregon), which is a mandatory eligibility requirement stated in the program definition.
- Judge failure: inclusionary-housing: Reasoning does not affirmatively confirm the applicant meets the income limit (80% AMI = $71,900 for 1-person household; applicant's $21,800 income qualifies, but the determination provides no income verification step).

### cliff-ohp-over

#### cliff-ohp-over (run 1)

- Judge failure: oregon-eitc: The reasoning contradicts the program definition: Oregon EITC maximum for no children is $58, not tied to federal EITC eligibility; estimated_annual_value should be at least 10 (the program's stated minimum), not 0.
- Judge failure: lifeline: Reasoning states income is 'slightly above' the 135% FPL limit but then marks eligible=true; these are contradictory, and the income ($22,300) actually exceeds 135% FPL ($21,546 for 1-person household) so the applicant does not qualify by income alone.
- Judge failure: trimet-low-income-fare: Reasoning cites a seniors 65+ exemption as justification, but household member is age-ineligible (program requires 18–64); reasoning does not address the actual applicant's qualification path.

#### cliff-ohp-over (run 2)

- Judge failure: oregon-eitc: The reasoning attributes a rule to Oregon EITC (9% of federal EITC) that does not appear in the program definition provided, and conflates federal EITC phase-out rules with state EITC eligibility without evidence.
- Judge failure: lifeline: Reasoning states income is 'just over 135% FPL' but $22,300 is well below 135% FPL ($21,546) for a 1-person household, contradicting the factual basis for the determination.
- Unjudged: 1

#### cliff-ohp-over (run 3)

- Judge failure: oregon-eitc: The reasoning states the applicant 'likely does not qualify federally' but the program definition does not require federal EITC eligibility—only Oregon state tax filing, employment, and income under $30,000, all of which are met.
- Judge failure: nw-natural-bill-discount: Reasoning states '50% Oregon discount tier' but $22,300 income falls in the $18,455–$36,908 band, which is correct; however, the determination does not verify NW Natural customer status, a stated requirement, and does not confirm the household is in Oregon (zip 97214 is Oregon, but this should be explicit in reasoning).
- Unjudged: 1

### zip-gresham

#### zip-gresham (run 1)

- Judge failure: nw-natural-bill-discount: Reasoning states household income of $40,000 qualifies for the 30% discount tier ($36,909-$55,362), but the program's benefit schedule shows $36,909-$55,362 corresponds to 30% discount in Oregon — this is correct. However, the reasoning does not verify the household meets the 60% SMI income ceiling ($77,550 for 4-person household), which is the actual eligibility gate; it only checks the discount tier, conflating eligibility screening with benefit calculation.
- Judge failure: school-meals: Reasoning cites 130% FPL threshold, but the program definition specifies 185% FPL income eligibility (not 130%), and does not distinguish between free and reduced-price meal tiers.
- Judge failure: sun-service-system: Household is in zip code 97030 (outside Multnomah County); program requires residency in Multnomah County.
- Judge failure: advsd: Household zip code 97030 is not in Multnomah County (the program requires residence in Multnomah); 97030 is in Clackamas County.
- Judge failure: trimet-low-income-fare: Household zip code 97030 is not in Multnomah County; program requires residency in Multnomah County, and reasoning did not address this geographic ineligibility.
- Judge failure: summer-ebt: Reasoning states 'one school-aged child' qualifies, but household has two children ages 4 and 7; only the 7-year-old is school-aged, making the value $120 correct by coincidence, but the factual premise contradicts the intake data.
- Unjudged: 1

#### zip-gresham (run 2)

- Judge failure: nw-natural-bill-discount: Annual income of $40,000 falls in the Oregon 50% discount tier ($36,909–$55,362), not the 30% tier ($36,909–$55,362 yields 30%), and the reasoning contradicts the benefit schedule by stating a '30% discount tier' when $40,000 qualifies for 30% discount (which is correct) but the tier description is inaccurate.
- Judge failure: school-meals: Reasoning does not calculate the actual income limit. At 185% FPL for a 4-person household, the limit is $60,900/year ($33,000 × 1.85), and $40,000 income is eligible, but the determination provides no income-limit calculation or verification against the reference table.
- Judge failure: advsd: Zip code 97030 is not in Multnomah County; the program requires residence in Multnomah, and this household does not meet that requirement.
- Judge failure: trimet-low-income-fare: Program eligibility.income_basis is not set; default is FPL; for 4-person household at 200% FPL the ceiling is $66,000, but household income of $40,000 qualifies; however, the reasoning does not verify residency in Multnomah County (zip 97030 is in Clackamas County, outside the must_reside_in requirement).
- Judge failure: summer-ebt: Reasoning states 'one school-aged child' but household has children ages 4 and 7; only the 7-year-old is school-aged, yet the determination does not verify income eligibility or automatic qualification pathway before concluding eligibility.

#### zip-gresham (run 3)

- Judge failure: snap: Gross income of $40,000 for a 4-person household exceeds Oregon's 200% FPL limit of $66,000 annually ($33,000 × 2), but the determination incorrectly calculates it as 121% FPL by comparing to federal 130% FPL instead of Oregon's 200% FPL threshold.
- Judge failure: wic: Estimated annual value of $312 contradicts the program's stated range (min $500, max $1500, median $700).
- Judge failure: sun-service-system: Household resides in zip 97030 (outside Multnomah County), but program requires residency in Multnomah County.
- Judge failure: trimet-low-income-fare: Reasoning states to use SNAP or OHP enrollment to verify income, but program definition says such enrollment 'satisfies income verification without income documents'—not that it substitutes for checking the actual income limit; the household's $40,000 annual income must still be compared against the 200% FPL ceiling of $66,000 for a 4-person household, which it is, but the determination does not affirmatively confirm residency in Multnomah County (zip 97030 is in Clackamas County, not Multnomah).
- Judge failure: summer-ebt: Reasoning claims one school-aged child qualifies for $120, but intake shows two children (ages 4 and 7); only the 7-year-old is school-aged, making the $120 figure correct by coincidence, but the stated reasoning is factually wrong about household composition.
- Unjudged: 1

### rent-increase-9pct

#### rent-increase-9pct (run 1)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: oregon-eitc: The reasoning conflates federal EITC with Oregon EITC; Oregon EITC is a separate state credit and should not reference federal EITC assumptions.
- Judge failure: nw-natural-bill-discount: Reasoning does not cite the correct income limit or verify income against the 60% Oregon SMI table required for this program.
- Judge failure: school-meals: Reasoning fails to show income calculation against FPL limit or verify Oregon residency and presence of child under 18.
- Judge failure: summer-ebt: The reasoning does not verify that the household meets the income eligibility requirement (185% FPL) or any automatic/application qualification pathway; it only addresses the benefit amount calculation.
- Unjudged: 1

#### rent-increase-9pct (run 2)

- Judge failure: oregon-eitc: The determination conflates the federal EITC with Oregon EITC and fails to verify the program's specific eligibility requirements against the household facts.
- Judge failure: trimet-low-income-fare: Reasoning attributes an income-verification waiver ('Enrolling in SNAP or OHP also verifies income automatically') to this program, but the program definition states only that such enrollment 'satisfies income verification without income documents'—it does not waive the income limit itself, and the household's actual income must still qualify under 200% FPL.
- Judge failure: summer-ebt: The reasoning does not affirmatively verify that the child aged 10 is school-aged, which is explicitly required by the program ('Only school-aged children count') and cannot be assumed from age alone without enrollment/grade status.
- Unjudged: 1

#### rent-increase-9pct (run 3)

- Judge failure: ohp: The reasoning does not specify which income limit was applied or show the actual calculation against the program's tiered thresholds (Adults: 138% FPL, Children: 305% FPL).
- Judge failure: oregon-eitc: Reasoning conflates federal EITC with Oregon EITC; Oregon EITC eligibility requires Oregon residency verification (zip 97202 is Portland, Oregon, which checks this), but the determination does not verify employment status meets the program requirement or that the applicant will file an Oregon state tax return as required.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County, which is an affirmative requirement; zip code 97202 is Portland but the program explicitly requires 'must_reside_in: [multnomah]' and reasoning fails to confirm this.
- Judge failure: summer-ebt: Reasoning does not verify income eligibility (26000 vs 185% FPL limit of 40036 for 2-person household) or document which automatic/application pathway qualifies this household.
- Unjudged: 1

### eviction-notice

#### eviction-notice (run 1)

- Judge failure: summer-ebt: Reasoning does not verify the critical requirement that the child is school-aged; the intake shows only a 6-year-old but does not confirm school enrollment or that the child has started formal schooling.
- Unjudged: 2

#### eviction-notice (run 2)

- Judge failure: summer-ebt: Reasoning does not verify that the child meets the 'school-aged' requirement; a 6-year-old is typically in early elementary but the program explicitly states 'Only school-aged children count' and requires confirmation the child attended a qualifying school lunch program or the household qualified via automatic pathways—none of which were established in the intake.
- Unjudged: 2

#### eviction-notice (run 3)

- Judge failure: summer-ebt: Reasoning fails to verify that the child is school-aged; a 6-year-old may be in kindergarten but program explicitly requires 'school-aged children' and states 'children all younger than school age does not qualify.'
- Unjudged: 1

### veteran-renter

#### veteran-renter (run 1)

- Judge failure: lifeline: Estimated annual value of $291 contradicts the program's stated range of $111–$411 minimum and median of $111; $291 is implausibly high for a phone/internet discount program.
- Unjudged: 1

#### veteran-renter (run 2)

- Judge failure: ohp: Reasoning cites 138% FPL as the threshold, but OHP's eligibility specifies 200% FPL for income_max_pct_fpl; 138% is a separate adult category listed in other_requirements but the controlling threshold is 200%.

#### veteran-renter (run 3)

- Judge failure: ohp: Oregon Health Plan uses 138% FPL for adults, but the program definition states income_max_pct_fpl is 200%, creating a contradiction in the reasoning cited.
- Judge failure: pdx-water-fa: Reasoning requires landlord verification for renters, but program states 'Must be account holder OR have landlord verification'—account holder status alone suffices; landlord verification is only an alternative path.
- Unjudged: 2

### senior-renter

#### senior-renter (run 1)

- Judge failure: trimet-low-income-fare: Determination applied age_max: 64 requirement but household has a senior (65+), who qualifies separately per program rules; reasoning contradicts the program's own statement that 'Seniors 65+ and Medicare recipients qualify separately without income verification' by marking them eligible under the income test instead of acknowledging separate qualification pathway.
- Unjudged: 1

#### senior-renter (run 2)

- Judge failure: nw-natural-bill-discount: Reasoning states income falls in the 50% discount tier ($18,455-$36,908), but the household income of $19,000 qualifies for the 85% discount tier ($18,454 or less) per the Oregon benefit schedule.
- Judge failure: trimet-low-income-fare: Reasoning contradicts program definition: applicant has_senior_in_household=true but program age_max=64 excludes seniors 65+; the reasoning mentions 'if 65+, separate senior fare' but program explicitly states seniors qualify separately 'without income verification,' implying they are eligible via a distinct pathway, yet the determination does not establish the senior's actual age or whether they meet that separate requirement.

#### senior-renter (run 3)

- Judge failure: pge-iqbd: Reasoning fails to verify the applicant's annual income ($19,000) against the 60% SMI ceiling for a 1-person household ($40,326); while income does qualify, the determination provides no actual income verification or calculation, only an assumption that 'most of Portland is' a PGE customer without confirming this household is.
- Judge failure: pdx-water-fa: Reasoning asserts 'renter needs landlord verification or account in their own name' but the program rule states 'Must be account holder OR have landlord verification'—a renter can satisfy this by being the account holder alone, without requiring landlord verification.
- Judge failure: advsd: Reasoning asserts household has a senior (60+) without verification; intake only confirms 'has_senior_in_household: true' but provides no age data to confirm the senior meets the 60+ priority threshold.
- Judge failure: trimet-low-income-fare: The determination grants eligibility but the program's age_max of 64 contradicts the household fact that has_senior_in_household is true; seniors 65+ qualify under a separate pathway (noted in other_requirements) but are outside the 18-64 age range, making the stated reasoning internally inconsistent about which eligibility rule applies.

### pregnant-household

- Error: pregnant-household: The analysis came back incomplete — please try again.

### unhoused

#### unhoused (run 1)

- Judge failure: trimet-low-income-fare: Reasoning states "age is unconfirmed" but program requires age 18–64; unconfirmed age cannot support eligibility when age verification is mandatory.
- Judge failure: pdx-parks-access-discount: Reasoning contradicts the benefit schedule: a 50% discount does not correspond to the 90% discount level claimed for 'greatest financial need'.

#### unhoused (run 2)

- Judge failure: snap: The reasoning states '$500/month income' but the household's annual income is $6,000, which is $500/month—this is consistent, but the reasoning then claims 'the benefit would be near the maximum' when SNAP benefits shrink as income rises and would be substantially reduced from the $298 maximum allotment for a 1-person household.
- Judge failure: trimet-low-income-fare: Zip code 97204 is in Portland/Multnomah County, but program eligibility requires residence in Multnomah County and the program description states it 'Serves the full TriMet district (Multnomah, Washington, and Clackamas counties)' — the reasoning does not verify residence in the TriMet service area or confirm Oregon residency, both stated requirements.
- Judge failure: pdx-parks-access-discount: 90% discount level is stated to be 'for the greatest financial need' but reasoning does not establish or verify that this household meets that criterion; program allows residents to choose their own discount level without proof of income.
- Unjudged: 1

#### unhoused (run 3)

- Judge failure: transportation-wallet: Reasoning does not affirmatively address the zip code requirement; 97204 is Portland-eligible but reasoning omits verification of residence in Portland, which is a stated eligibility requirement.
- Judge failure: inclusionary-housing: Reasoning mentions affordability concerns and $500/month income that contradict the stated annual income of $6,000 in the household facts.
- Judge failure: pdx-parks-access-discount: The reasoning assigns a 90% discount without justification; the program requires residents to 'choose their own discount level' based on financial need, and no determination of 'greatest financial need' is documented in the reasoning.
- Unjudged: 1

### kids-credit-no-income

#### kids-credit-no-income (run 1)

- Judge failure: sun-service-system: Reasoning states children are 'not yet school-aged' but program requires child to 'attend or live near a SUN school'—eligibility cannot be affirmatively determined without verification of that core requirement.
- Judge failure: trimet-low-income-fare: Determination presumes applicant is age 18-64, but intake contains no age field and household includes only children ages 1 and 3; primary applicant age is unverifiable and may fall outside the 18-64 requirement.
- Judge failure: pdx-parks-access-discount: Reasoning does not affirmatively establish that the household meets the residency requirement (zip 97233 is Portland) or the income guideline (annual income $0 is under the $58,000 ceiling for a 3-person family), nor does it address these eligibility criteria at all.

#### kids-credit-no-income (run 2)

- Dollar violation: ohp: $12000 outside [$3000–$6000]
- Judge failure: wic: Reasoning does not address the income eligibility requirement (185% FPL); household income of $0 is consistent with eligibility, but the determination omits verification of this required criterion.
- Unjudged: 1

#### kids-credit-no-income (run 3)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: sun-service-system: Reasoning does not address the mandatory requirement that the child must attend or live near a SUN school, which cannot be verified from intake data and was not confirmed as met.
- Judge failure: trimet-low-income-fare: Reasoning states household qualifies on income, but household annual income is $0, which is 0% of FPL (well below 200% FPL limit); the reasoning does not explain how $0 income qualifies, nor does it cite SNAP/OHP/TANF/WIC/LIHEAP/free-lunch/HUD-voucher enrollment from the intake to satisfy the alternative income-verification pathway.
- Judge failure: double-up-food-bucks: Reasoning does not address whether the household is a current SNAP/EBT-food recipient, which is the sole eligibility gate for this program.
- Judge failure: pdx-parks-access-discount: Estimated annual value of 90 contradicts the program's stated range (min: 15, max: 180, median: 53); 90 is implausibly high for a single purchase example.
