# Eval Report

- Date: 2026-12-07T17:14:51.849Z
- Eligibility model: claude-sonnet-5-5
- Effort: low
- Judge model: claude-haiku-4-5-20251001
- Git SHA: 8d53812
- Runs per case: 3
- Cases: 15
- Note: `james` and `rose` came back incomplete in this run and were rerun on their own the same day (three runs each, same model and settings); their rows are from that rerun. `unhoused` was re-scored without a rerun after its answer key moved `oregon-eitc` from ineligible to uncertain; under the earlier key it scored F1 0.93 in all three runs.

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 1.00 | 1.00 | 1.00 | 100% | 50% | 83% |  |
| maria (run 2) | 1.00 | 1.00 | 1.00 | 100% | 50% | 75% |  |
| maria (run 3) | 1.00 | 1.00 | 1.00 | 100% | 50% | 71% |  |
| james (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 72% |  |
| james (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 83% |  |
| james (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 88% |  |
| rose (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 75% |  |
| rose (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| rose (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 65% |  |
| cliff-snap-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 74% |  |
| cliff-snap-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 89% |  |
| cliff-snap-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 88% |  |
| cliff-snap-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 84% |  |
| cliff-snap-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 84% |  |
| cliff-snap-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 89% |  |
| cliff-ohp-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| cliff-ohp-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 79% |  |
| cliff-ohp-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| cliff-ohp-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| zip-gresham (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 88% |  |
| zip-gresham (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 63% |  |
| zip-gresham (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 63% |  |
| rent-increase-9pct (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 78% |  |
| rent-increase-9pct (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| rent-increase-9pct (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 89% |  |
| eviction-notice (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 95% |  |
| eviction-notice (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| eviction-notice (run 3) | 1.00 | 1.00 | 1.00 | 95% | — | 90% |  |
| veteran-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 81% |  |
| veteran-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| veteran-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| senior-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 79% |  |
| senior-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| senior-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% |  |
| pregnant-household (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| pregnant-household (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 85% |  |
| pregnant-household (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| unhoused (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| unhoused (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 67% |  |
| unhoused (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 85% |  |
| kids-credit-no-income (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 76% |  |
| kids-credit-no-income (run 2) | 1.00 | 1.00 | 1.00 | 95% | 100% | 76% |  |
| kids-credit-no-income (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 86% |  |
| Aggregate | 1.00 | 1.00 | 1.00 | 100% | 88% | 83% |  |

## Speed and tokens

Analysis requests only, retries included. The judge is not counted, and neither are analyses that failed.

| case | seconds | requests | input | cache write | cache read | output |
| --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 45.4 | 1 | 220 | 32117 | 0 | 8314 |
| maria (run 2) | 75.7 | 1 | 220 | 0 | 32117 | 12779 |
| maria (run 3) | 78.0 | 1 | 220 | 0 | 32117 | 13150 |
| james (run 1) | 68.4 | 1 | 189 | 32117 | 0 | 11671 |
| james (run 2) | 43.2 | 1 | 189 | 0 | 32117 | 8008 |
| james (run 3) | 62.2 | 1 | 189 | 0 | 32117 | 10820 |
| rose (run 1) | 67.7 | 1 | 175 | 0 | 32117 | 11328 |
| rose (run 2) | 74.4 | 1 | 175 | 0 | 32117 | 12294 |
| rose (run 3) | 78.4 | 1 | 175 | 0 | 32117 | 12737 |
| cliff-snap-under (run 1) | 9684.1 | 2 | 396 | 64234 | 0 | 11379 |
| cliff-snap-under (run 2) | 64.8 | 1 | 198 | 0 | 32117 | 11133 |
| cliff-snap-under (run 3) | 69.3 | 1 | 198 | 0 | 32117 | 11536 |
| cliff-snap-over (run 1) | 71.4 | 1 | 198 | 0 | 32117 | 12010 |
| cliff-snap-over (run 2) | 78.5 | 1 | 198 | 0 | 32117 | 12970 |
| cliff-snap-over (run 3) | 77.0 | 1 | 198 | 0 | 32117 | 12919 |
| cliff-ohp-under (run 1) | 59.5 | 1 | 192 | 0 | 32117 | 10179 |
| cliff-ohp-under (run 2) | 58.7 | 1 | 192 | 0 | 32117 | 9771 |
| cliff-ohp-under (run 3) | 61.0 | 1 | 192 | 0 | 32117 | 10373 |
| cliff-ohp-over (run 1) | 68.8 | 1 | 192 | 0 | 32117 | 11471 |
| cliff-ohp-over (run 2) | 70.2 | 1 | 192 | 0 | 32117 | 11768 |
| cliff-ohp-over (run 3) | 62.5 | 1 | 192 | 0 | 32117 | 10347 |
| zip-gresham (run 1) | 73.5 | 1 | 220 | 0 | 32117 | 12080 |
| zip-gresham (run 2) | 67.7 | 1 | 220 | 0 | 32117 | 11147 |
| zip-gresham (run 3) | 79.4 | 1 | 220 | 0 | 32117 | 12979 |
| rent-increase-9pct (run 1) | 70.4 | 1 | 216 | 0 | 32117 | 11675 |
| rent-increase-9pct (run 2) | 70.4 | 1 | 216 | 0 | 32117 | 11073 |
| rent-increase-9pct (run 3) | 63.3 | 1 | 216 | 0 | 32117 | 10678 |
| eviction-notice (run 1) | 67.0 | 1 | 198 | 0 | 32117 | 11240 |
| eviction-notice (run 2) | 73.0 | 1 | 198 | 0 | 32117 | 12194 |
| eviction-notice (run 3) | 69.0 | 1 | 198 | 0 | 32117 | 11674 |
| veteran-renter (run 1) | 45.6 | 1 | 192 | 0 | 32117 | 8072 |
| veteran-renter (run 2) | 43.5 | 1 | 192 | 0 | 32117 | 7933 |
| veteran-renter (run 3) | 625.7 | 2 | 384 | 32117 | 32117 | 8124 |
| senior-renter (run 1) | 55.0 | 1 | 189 | 32117 | 0 | 9345 |
| senior-renter (run 2) | 73.2 | 1 | 189 | 0 | 32117 | 11892 |
| senior-renter (run 3) | 58.6 | 1 | 189 | 0 | 32117 | 9962 |
| pregnant-household (run 1) | 69.9 | 1 | 192 | 0 | 32117 | 11556 |
| pregnant-household (run 2) | 73.6 | 1 | 192 | 0 | 32117 | 11955 |
| pregnant-household (run 3) | 59.0 | 1 | 192 | 0 | 32117 | 10154 |
| unhoused (run 1) | 43.4 | 1 | 193 | 0 | 32117 | 7200 |
| unhoused (run 2) | 41.8 | 1 | 193 | 32117 | 0 | 7499 |
| unhoused (run 3) | 38.9 | 1 | 193 | 0 | 32117 | 7243 |
| kids-credit-no-income (run 1) | 45.6 | 1 | 200 | 0 | 32117 | 8440 |
| kids-credit-no-income (run 2) | 40.6 | 1 | 200 | 0 | 32117 | 7920 |
| kids-credit-no-income (run 3) | 75.1 | 1 | 200 | 0 | 32117 | 12542 |
| Mean | 289.8 | 1.04 | 206 | 4996 | 28548 | 10701 |

## Failures

### maria

#### maria (run 1)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: erdc: Monthly income stated as $4,000 contradicts the household's annual income of $48,000 (which equals $4,000/month), but the copay band $2,750–$4,124.99 is stated as a monthly income range; the household's countable monthly income of $4,000 falls within this band only by coincidence, and the reasoning does not verify whether annual income $48,000 meets the 200% FPL eligibility ceiling of $66,000 (200% × $33,000 for family of 4).
- Judge failure: nw-natural-bill-discount: Reasoning assigns 30% discount for income $36,909–$55,362, but household income $48,000 falls in the $36,909–$55,362 band which corresponds to 30% discount in Oregon, not 30% as a separate band; the stated range is correct but the reasoning description is unclear—however, the core error is that the determination does not verify NW Natural customer status, which is an explicit 'other_requirements' in the program definition.
- Judge failure: summer-ebt: The reasoning does not affirmatively confirm that the household meets the income eligibility requirement (185% FPL) or qualifies through automatic/application pathways as required by the program definition.
- Unjudged: 3

#### maria (run 2)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Reasoning contradicts program definition: OHP eligibility is household-based, not individual-based; the determination cannot approve children while rejecting adults, nor can it estimate value for partial household coverage.
- Judge failure: pdx-renter-relocation: Determination does not verify that tenant demanded payment in writing within 45 days, which is listed as a required eligibility criterion.
- Judge failure: erdc: Annual income of $48,000 exceeds the 200% FPL income limit of $66,000 for a 4-person household, but reasoning does not affirm this calculation or acknowledge the eligibility requirement.
- Judge failure: nw-natural-bill-discount: Determination assigns 30% discount band, but $48,000 income falls in the 15% discount band per Oregon benefit schedule ($36,909 to $55,362 at 30% ends at $55,362; $48,000 is in $36,909–$55,362 range, which is correct, but the stated value of $350 and discount percentage require verification against the correct band assignment).
- Judge failure: summer-ebt: The determination does not verify income eligibility against the 185% FPL threshold required by the program, nor does it confirm the children attend a qualifying school or that the household qualifies through an automatic pathway (SNAP, TANF, OHP, or foster care).
- Unjudged: 1

#### maria (run 3)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Reasoning states adults are 'just over' 138% FPL limit but does not calculate or verify this claim against the reference tables; for a 4-person household at $48,000 annual income, adults qualify at 138% FPL ($45,540), contradicting the stated reasoning.
- Judge failure: oregon-eitc: The reasoning claims Oregon credit is 9% of the federal credit, but the program definition provides specific Oregon EITC credit amounts ($390 for one child, $644 for two children, etc.) with no mention of a 9% federal-credit calculation.
- Judge failure: lifeline: Reasoning states eligibility depends on SNAP/OHP enrollment, but program allows EITHER income-based OR program-enrollment qualification; household income of $48,000 is 174% FPL for 4-person household, exceeding the 135% threshold, so eligibility determination and reasoning are contradicted by the reference tables and program definition.
- Judge failure: trimet-low-income-fare: Determination does not verify that household income ($48,000) is within the 200% FPL limit ($66,000 for 4-person household); reasoning mentions SNAP enrollment as alternative verification but provides no evidence the household is actually enrolled in SNAP or other qualifying programs.
- Judge failure: summer-ebt: Reasoning fails to verify that children are school-aged; program explicitly requires only school-aged children count, and the intake shows children ages 5 and 8—the 5-year-old may not yet be school-aged depending on enrollment.
- Unjudged: 4

### james

#### james (run 1)

- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies for '85% discount tier' and '15% of SMI grants,' but household income of $0 is well below the Oregon SMI threshold ($40,326 at 60% SMI for 1-person), making the tier assignment unclear and the 15% SMI grant reference potentially misapplied to the discount eligibility logic.
- Judge failure: lifeline: Reasoning states household qualifies 'by income alone' but household annual income is $0, which is well below 135% FPL ($21,546 for 1-person), yet the determination does not explain the basis for eligibility or acknowledge that income alone cannot be verified as the qualifying criterion.
- Judge failure: trimet-low-income-fare: Reasoning asserts income qualification but household annual income is $0, which meets the 200% FPL limit ($31,920), yet the determination does not address the actual income facts or explain why $0 income satisfies the program; more critically, the reasoning pivots to 'SNAP or OHP enrollment would verify it' but the intake contains no data showing the household is enrolled in these programs.
- Judge failure: pdx-garbage-discount: Determination does not verify income eligibility (annual income $0 must be compared to 30% AMI limit of $26,950 for 1-person household); does not verify Water Bureau Tier 2 enrollment status; does not verify single-family ownership or account holder status for both garbage and water/sewer/stormwater bills.
- Judge failure: pdx-parks-access-discount: Reasoning states applicant 'qualifies for the highest discount level' (90%) but provides no justification; program allows self-selection of discount level regardless of need, and no eligibility rule about disability or veteran status determines discount tier.

#### james (run 2)

- Judge failure: advsd: Household zip code 97203 is in Portland/Multnomah County, but the program eligibility requires residence in 'multnomah' and the reasoning does not address the geographic requirement or confirm Multnomah County residency.
- Judge failure: trimet-low-income-fare: Reasoning states "Income and age qualify" but household annual income is $0 (qualifies) while age is not provided in intake data, making age verification impossible to affirmatively confirm.
- Judge failure: pdx-garbage-discount: Determination does not verify the critical requirement that household is enrolled in Portland Water Bureau Tier 2 financial assistance, which is mandatory for garbage bill assistance eligibility.

#### james (run 3)

- Judge failure: pdx-garbage-discount: Reasoning does not verify homeownership requirement or single-family house status; intake shows housing_status 'own' but provides no documentation of single-family occupancy, account holder status, or Water Bureau enrollment eligibility.
- Judge failure: pdx-parks-access-discount: Reasoning claims applicant 'qualifies for the highest discount level' (90% per benefit_schedule) but bases savings estimate ($53) on 50% discount, contradicting itself; also fails to verify residency in Portland (zip 97203 is valid, but no eligibility reasoning addresses the 'must_reside_in Portland' requirement).
- Unjudged: 1

### rose

#### rose (run 1)

- Judge failure: snap: Reasoning fails to apply the senior exemption from gross income limit; household has senior (has_senior_in_household: true) and should be evaluated on net income test only, not gross income limit.
- Judge failure: senior-prop-tax-deferral: Reasoning affirms eligibility based on 'age 62+' but intake field has_senior_in_household=true without confirming applicant's actual age meets the 62-year minimum; this is a material eligibility requirement that cannot be verified from the data provided.
- Judge failure: lifeline: Income of $21,600 is well below the 135% FPL limit of $21,546 ($15,960 × 1.35), contradicting the reasoning that income exceeds the limit by $54.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify the applicant's age; program requires age 18–64 for income-based route, but intake contains no age field, and applicant is retired with a senior in household—likely 65+, which would disqualify from income-based eligibility and require separate senior qualification not established here.
- Unjudged: 1

#### rose (run 2)

- Judge failure: advsd: Reasoning does not verify the mandatory residency requirement: zip code 97266 is in Multnomah County/Portland (confirmed by reference table), but the determination never explicitly confirms residency in Multnomah County, which is stated as a 'must_reside_in' requirement.
- Judge failure: trimet-low-income-fare: Household member is a senior (has_senior_in_household: true) but age is unknown; the program requires age_min 18 and age_max 64 for the income-based route, yet the reasoning assumes eligibility via 'senior fare if 65+' without confirming the senior is actually 65+ or that they are the applicant.
- Judge failure: pdx-garbage-discount: Reasoning does not verify the critical requirement that household is enrolled in Portland Water Bureau Tier 2 assistance; intake contains no evidence of this enrollment.

#### rose (run 3)

- Judge failure: pdx-water-fa: Reasoning states 'single-family residential customer' but household is a single person (1-person household), not a family; this mischaracterizes the household composition.
- Judge failure: senior-prop-tax-deferral: Reasoning states 'Age 62+' as a fact, but household intake contains no age field and only indicates 'has_senior_in_household: true'—the applicant's actual age is unverified and cannot be affirmed from intake data.
- Judge failure: transportation-wallet: Determination does not verify residency in Portland; zip code 97266 is confirmed as Portland but reasoning omits this critical check against must_reside_in requirement.
- Judge failure: lifeline: Income of $21,600 is below 135% FPL limit ($21,546), so applicant qualifies by income alone without needing SNAP/OHP/SSI enrollment.
- Judge failure: trimet-low-income-fare: Reasoning contradicts program definition: applicant is retired with senior in household but age is unknown; program explicitly states 'Seniors 65+ and Medicare recipients qualify separately without income verification' yet determination cites age-contingent eligibility without establishing applicant's age or confirming 65+.
- Judge failure: pdx-garbage-discount: Determination does not verify that household is enrolled in Portland Water Bureau Tier 2 assistance, which is a mandatory requirement, not a consequence of income eligibility alone.

### cliff-snap-under

#### cliff-snap-under (run 1)

- Judge failure: ohp: Reasoning fails to apply the correct OHP income limits (138% FPL for adults, 305% FPL for children) and does not calculate whether household income meets these thresholds against the 2026 FPL table provided.
- Judge failure: nw-natural-bill-discount: The reasoning states a 50% discount tier, but $35,000 annual income for a 3-person Oregon household falls in the $18,455–$36,908 range, which yields a 50% discount according to the benefit schedule—this is correct. However, the reasoning does not verify NW Natural customer status, which is an explicit requirement ('Must be NW Natural customer'), and the intake contains no field confirming the applicant is an NW Natural customer.
- Judge failure: advsd: Household resides in zip 97206 (Portland), but program eligibility requires residence in Multnomah County only; the determination does not verify or acknowledge the county residency requirement.
- Judge failure: trimet-low-income-fare: The determination does not verify that the household member applying for the TriMet reduced fare falls within the required age range (18–64), and the intake provides no age data for the applicant.
- Judge failure: pdx-parks-access-discount: Reasoning does not affirmatively establish that the household meets the program's residency requirement (must reside in Portland) or income guideline (family of 3 up to $58,000); the determination omits these eligibility checks.
- Unjudged: 1

#### cliff-snap-under (run 2)

- Judge failure: ohp: Reasoning does not calculate specific income limits against FPL thresholds required by the program definition (Adults 138% FPL, Children 305% FPL).
- Judge failure: school-meals: Reasoning provides no calculation or citation of income limits; cannot verify eligibility determination against the 185% FPL threshold required by the program.
- Unjudged: 1

#### cliff-snap-under (run 3)

- Judge failure: trimet-low-income-fare: Reasoning fails to verify residency in Multnomah County, which is a stated requirement; zip code 97206 is in Multnomah but the determination does not confirm this.
- Judge failure: summer-ebt: Reasoning does not verify income eligibility: household income of $35,000 must be compared to 185% FPL limit for 3-person household ($50,542), and school-age status of the 9-year-old child is not confirmed.
- Unjudged: 4

### cliff-snap-over

#### cliff-snap-over (run 1)

- Judge failure: erdc: Monthly income calculation contradicts household facts: $36,000 annual ÷ 12 = $3,000/month, but this must be verified against the program's income limit (200% FPL for family of 3 = $54,640/year or $4,553/month), which the reasoning does not establish or reference.
- Judge failure: school-meals: Reasoning does not explain which income limit was applied or show the actual calculation against the 185% FPL ceiling for this 3-person household.
- Judge failure: summer-ebt: Reasoning asserts child 'likely qualifies' through 'school meal eligibility or automatic enrollment through SNAP' but intake provides no information about school meal program participation or SNAP receipt, and the determination does not verify either qualification pathway required by the program.
- Unjudged: 1

#### cliff-snap-over (run 2)

- Judge failure: ohp: Reasoning contradicts the household facts: the determination treats adult and child eligibility separately, but OHP requires evaluating the entire 3-person household against the applicable limits (adults at 138% FPL, children at 305% FPL), not individual members in isolation.
- Judge failure: school-meals: Reasoning states household is at 132% FPL, but actual calculation is 36000/27320 = 131.8% FPL; more critically, the program eligibility ceiling is 185% FPL, not 132%, so the reasoning misidentifies the applicable threshold and creates confusion about which tier applies.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify residency in Multnomah County; zip 97206 is Portland but program explicitly requires 'must_reside_in: [multnomah]' and no residency documentation is confirmed in intake.
- Unjudged: 1

#### cliff-snap-over (run 3)

- Judge failure: erdc: Monthly income stated as $3,000/mo ($36,000/yr ÷ 12) falls in the Family of 3, $2,277–$3,414.99 range per the benefit schedule, which carries a $5 copay; however, the reasoning does not affirmatively verify that $36,000/yr meets the 200% FPL income limit ($54,640 for family of 3), which is a required eligibility criterion.
- Judge failure: nw-natural-bill-discount: Reasoning cites Oregon 50% discount tier ($18,455–$36,908) but household income of $36,000 falls within that range; however, the program's eligibility requirement is 60% SMI ($65,142 for a 3-person household), and the reasoning does not verify the household meets the 60% SMI income cap before applying the benefit schedule.
- Unjudged: 2

### cliff-ohp-under

#### cliff-ohp-under (run 1)

- Judge failure: lifeline: Income of $21,800 is below 135% FPL ($21,546), so the applicant qualifies on income alone; reasoning incorrectly states income is 'slightly above' the limit.

#### cliff-ohp-under (run 2)

- Judge failure: snap: Reasoning does not verify gross income limit: $21,800 annual income exceeds Oregon's $2,660/month ($31,920/year) limit for 1-person household, making applicant ineligible on gross income grounds.
- Judge failure: pdx-water-fa: Reasoning attributes a requirement ('single-family residential customers') to the program that is not in the program definition or eligibility criteria.
- Judge failure: pdx-parks-access-discount: Reasoning does not affirmatively apply the income guideline ($49,000 for single adult) to verify the household's $21,800 income is within the limit, nor does it confirm residence in Portland via zip code 97214.
- Unjudged: 1

#### cliff-ohp-under (run 3)

- Judge failure: pdx-water-fa: Reasoning states "the program targets single-family residential customers" but the program definition does not specify this requirement or exclude renters; it only requires account holder status or landlord verification.
- Judge failure: lifeline: Income of $21,800 is below 135% FPL limit ($21,546 for 1-person household); applicant qualifies by income alone without requiring SNAP/OHP enrollment.
- Unjudged: 1

### cliff-ohp-over

#### cliff-ohp-over (run 1)

- Judge failure: lifeline: Income of $22,300 is below 135% FPL limit ($21,546), not above it; household qualifies by income alone without requiring program enrollment.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively verify that household income of $22,300 is at or below 200% FPL ($31,920 for 1-person), which is the stated eligibility requirement.

#### cliff-ohp-over (run 2)

- Judge failure: lifeline: Household income of $22,300 is below 135% FPL limit ($21,546 for 1-person), so the reasoning contradicts the program definition and household facts.
- Judge failure: trimet-low-income-fare: Reasoning does not show income limit calculation against 200% FPL; $22,300 vs $31,920 (200% of $15,960 FPL for 1-person) must be explicit.

#### cliff-ohp-over (run 3)

- Judge failure: lifeline: Income calculation is wrong: $22,300 is well below 135% FPL ($21,546 for 1-person), not $750 above it.

### zip-gresham

#### zip-gresham (run 1)

- Judge failure: wic: Estimated annual value of $312 contradicts the program's stated range of $500–$1,500 (median $700); $312 is implausibly low even for a single child participant.
- Judge failure: summer-ebt: The determination does not verify that the household meets the income eligibility requirement (185% FPL) or qualifies through one of the automatic/application pathways required by the program.
- Unjudged: 1

#### zip-gresham (run 2)

- Judge failure: ohp: Reasoning fails to verify income against the correct FPL thresholds for mixed household composition (adults at 138% FPL, children at 305% FPL).
- Judge failure: erdc: Monthly income calculation is incorrect: $40,000 annual ÷ 12 = $3,333/month, but for Family of 4 at that income level, the copay should be $120/month (income $6,188–$8,714.99 range), not $5/month.
- Judge failure: school-meals: Reasoning fails to verify income eligibility against the 185% FPL ceiling ($61,050 for 4-person household); reasoning does not address whether household income of $40,000 meets this requirement.
- Judge failure: sun-service-system: Zip code 97030 is in Gresham, not Multnomah County; program requires residency in Multnomah County, and reasoning did not catch this disqualifying fact.
- Judge failure: trimet-low-income-fare: Reasoning assumes SNAP or OHP enrollment without evidence in intake; program requires residency in Multnomah County but household zip 97030 is not listed as Multnomah County.
- Judge failure: summer-ebt: Reasoning states 'one school-aged child' but household has two children ages 4 and 7; only the 7-year-old is school-aged, yet the determination does not verify that this child attended a qualifying school or that the household meets the 185% FPL income test ($60,975 for 4-person household), nor does it establish automatic qualification via SNAP/TANF/OHP.
- Unjudged: 1

#### zip-gresham (run 3)

- Judge failure: ohp: Reasoning states "Adults are under 138% FPL" but does not verify this against the actual FPL table; for a 4-person household at $40,000 annual income, 138% FPL = $45,540, so the statement is true but unsupported by explicit calculation shown.
- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies at 30% discount tier, but $40,000 annual income for a 4-person household exceeds the 60% SMI ceiling of $77,550 and falls within the Oregon benefit schedule tier of $36,909–$55,362, which correctly maps to 30% discount; however, the program requires income at or below 60% SMI ($77,550 for 4-person), and the reasoning does not verify this SMI-based eligibility requirement before applying the benefit schedule.
- Judge failure: wic: Reasoning omits that household has no pregnant, postpartum, breastfeeding adult or child under 5 to meet WIC's core eligibility requirement; only the 4-year-old could qualify, but program requires additional health/nutrition risk assessment that cannot be assumed in eligibility determination.
- Judge failure: school-meals: Reasoning states 'one school-age child' but household has two children (ages 4 and 7); the 4-year-old is typically preschool-age and may not qualify for school-meals programs.
- Judge failure: trimet-low-income-fare: Determination does not verify residency in Multnomah County (zip 97030 is outside Multnomah County, in Clackamas County) despite program requiring residence in Multnomah County.
- Judge failure: summer-ebt: Reasoning states 'one school-aged child gives $120' but household has two children ages 4 and 7; only the 7-year-old is school-aged, making the benefit $120 correct, but the reasoning contradicts the actual household composition by implying only one school-aged child without acknowledging the intake shows two children.
- Unjudged: 1

### rent-increase-9pct

#### rent-increase-9pct (run 1)

- Judge failure: ohp: Reasoning states parent is 13% under adult limit (138% FPL), but household income $26,000 is actually 20% OVER the adult ceiling of $21,840 (138% × $15,960 for 1-person FPL); child may qualify at 305% FPL but adult does not.
- Judge failure: oregon-eitc: Reasoning fails to verify the household's annual income of $26,000 against the program's one-child income limit of $50,434; the income is well below the limit so eligibility is consistent, but the determination does not affirmatively confirm this required check.
- Judge failure: trimet-low-income-fare: Program requires applicant age 18–64, but household includes only a 10-year-old child and no documented adult; reasoning does not resolve this fatal eligibility gap.
- Judge failure: summer-ebt: Determination does not verify income eligibility against the 185% FPL threshold required by the program.
- Unjudged: 2

#### rent-increase-9pct (run 2)

- Judge failure: summer-ebt: The reasoning does not affirmatively verify that the household meets the income eligibility requirement (185% FPL for a 2-person household = $40,036/year), and the household's $26,000 income, while apparently qualifying, is not explicitly confirmed against the FPL limit in the determination.
- Unjudged: 3

#### rent-increase-9pct (run 3)

- Judge failure: sun-service-system: Reasoning does not verify the mandatory requirement that household resides in Multnomah County; zip code 97202 is Portland but program requires Multnomah residency which was not explicitly confirmed.
- Judge failure: summer-ebt: Reasoning does not verify that the child age 10 is school-aged, or confirm household income of $26,000 is at or below 185% FPL ($40,036 for 2-person household); these are mandatory eligibility requirements not addressed in the determination.
- Unjudged: 2

### eviction-notice

#### eviction-notice (run 1)

- Judge failure: summer-ebt: The reasoning does not verify that the household meets the 185% FPL income limit ($50,542 for 3-person household); $32,000 annual income is below that threshold, but the determination omits any income verification against the program's eligibility requirement.
- Unjudged: 1

#### eviction-notice (run 2)

- Judge failure: oregon-eitc: The reasoning does not establish that household income ($32,000) is within the Oregon EITC limit for one child ($50,434), which is a required eligibility criterion; it only references federal EITC qualification without verifying the state-specific income cap.
- Judge failure: transportation-wallet: Reasoning does not affirmatively address the program's requirement that Access for All wallet requires referral by a participating community-based organization — the determination states this as a fact but does not confirm whether the household has obtained such a referral, which is a mandatory eligibility gate.
- Judge failure: summer-ebt: The reasoning does not affirmatively establish that the household meets the income eligibility requirement (185% FPL for a 3-person household = $50,542; actual income is $32,000, which qualifies, but the determination never verifies this). More critically, the child is age 6, which is typically pre-school-aged or early elementary; the determination assumes the child is 'school-aged' without evidence from the intake, and the program explicitly states 'Only school-aged children count' and 'A household whose children are all younger than school age does not qualify.' The intake provides no school enrollment or grade information.
- Unjudged: 4

#### eviction-notice (run 3)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: trimet-low-income-fare: The reasoning claims enrollment in SNAP or OHP satisfies eligibility, but the intake provides no evidence of such enrollment; it only states employment status and income. The determination must verify one of these programs or rely solely on the income test.
- Judge failure: summer-ebt: Reasoning does not verify that the household meets the 185% FPL income limit ($50,542 for 3-person household); $32,000 income is eligible, but the determination does not confirm this calculation against the reference table.
- Unjudged: 1

### veteran-renter

#### veteran-renter (run 1)

- Judge failure: ohp: The reasoning cites 138% FPL as the threshold, but the program definition states income_max_pct_fpl is 200%, and the other_requirements note 138% FPL applies to adults under a different structure; the correct ceiling for a 1-person household is 200% of $15,960 = $31,920, not 138% FPL.
- Judge failure: pdx-water-fa: Reasoning states 'program covers single-family residential customers' but program definition does not contain this requirement; it only requires account holder status or landlord verification, with no restriction on housing type.
- Judge failure: pdx-parks-access-discount: Reasoning claims 90% discount applied, but program benefit schedule shows 90% is only for 'highest discount level, for the greatest financial need'—no eligibility criterion in the program definition establishes this household qualifies for that tier.

#### veteran-renter (run 2)

- Unjudged: 3

#### veteran-renter (run 3)

- Judge failure: snap: Benefit calculation contradicts program data: $1,500/month net ($18,000/year) exceeds the maximum monthly allotment of $298 for a 1-person household.
- Judge failure: ohp: Reasoning uses 138% FPL threshold, but program definition specifies income_max_pct_fpl of 200%, making the stated 138% limit not attributable to this program's rules.
- Unjudged: 1

### senior-renter

#### senior-renter (run 1)

- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies 'if the home is heated with NW Natural gas,' but the program requires being an NW Natural customer and does not condition eligibility on heating fuel type.
- Judge failure: advsd: Reasoning does not affirm the household meets the geographic requirement (must reside in Multnomah County); zip code 97211 is in Portland/Multnomah, but the determination provides no verification of residency in the required county.
- Judge failure: trimet-low-income-fare: The reasoning fails to verify the applicant's age; the intake has no age field, and the household has a senior but we cannot determine if that senior IS the applicant or if the applicant is 18-64. The determination assumes an age bracket without evidence.
- Unjudged: 1

#### senior-renter (run 2)

- Judge failure: nw-natural-bill-discount: Reasoning fails to verify the applicant meets the 60% SMI income ceiling ($40,326 for 1-person household); it only applies the discount band without confirming eligibility against the SMI threshold.
- Judge failure: trimet-low-income-fare: Program eligibility requires age 18–64; seniors 65+ qualify through a separate pathway, but the determination does not verify which pathway applies or acknowledge that the household's age is unknown from intake data.

#### senior-renter (run 3)

- Judge failure: advsd: Reasoning does not verify residency in Multnomah County (zip 97211 is Portland/Multnomah, which is correct, but the determination does not explicitly confirm this required eligibility criterion).
- Judge failure: trimet-low-income-fare: Reasoning assumes applicant is aged 60–64 or 65+, but intake contains no age field and employment_status 'retired' does not confirm age; program requires age_min 18 and age_max 64 for the main income-based track, making eligibility indeterminate without verified age.
- Unjudged: 1

### pregnant-household

#### pregnant-household (run 1)

- Unjudged: 2

#### pregnant-household (run 2)

- Judge failure: nw-natural-bill-discount: Reasoning applies Oregon benefit schedule discount bands instead of using the 60% SMI income ceiling ($52,734 for 2-person household); $35,000 income qualifies under SMI but reasoning incorrectly references only the discount tier without confirming SMI eligibility first.
- Judge failure: trimet-low-income-fare: The determination did not verify residency in Multnomah County (zip 97217 is Portland/Multnomah, which is correct), but failed to affirmatively confirm the applicant meets the age requirement (18–64); no age data was provided in the intake, so the reasoning should have noted this assumption rather than stating 'age fits' as a fact.
- Unjudged: 3

### unhoused

#### unhoused (run 1)

- Judge failure: oregon-eitc: Determination contradicts program definition: employment_required is true, but household reports employment_status 'unemployed' with no current earned income, yet reasoning states 'if the applicant had earned income last year' — the program requires employment, not past employment.
- Judge failure: portland-rides-ebike: Reasoning does not affirmatively address the age_min requirement (18+); household age is unknown and cannot be verified, making eligibility indeterminate rather than eligible.
- Unjudged: 1

#### unhoused (run 2)

- Judge failure: snap: Reasoning states household income is '$500/month' (~$6,000/year), which matches the intake, but then calculates benefit as '$298-$150 net calc' implying $150 net income deduction; this net-income arithmetic is unverifiable from intake data and appears to assume facts (expenses, deductions) the intake does not capture.
- Judge failure: transportation-wallet: Income qualification was not verified against the correct FPL ceiling; at 200% FPL for a 1-person household, the limit is $31,920/year, and the household's $6,000 income qualifies, but the reasoning does not show this calculation or acknowledge the income_basis is absent (defaulting to FPL).
- Judge failure: portland-rides-ebike: Reasoning does not address whether applicant's income of $6,000 is below the 60% AMI limit of $53,940 for a 1-person household, or whether applicant meets the age minimum of 18 or resides in Portland (zip 97204).
- Judge failure: pdx-parks-access-discount: Reasoning asserts a 90% discount applies, but the program definition states 90% is only for 'greatest financial need' with no criteria given to establish that this household qualifies for the highest tier rather than a lower one.
- Unjudged: 1

#### unhoused (run 3)

- Judge failure: trimet-low-income-fare: Reasoning does not verify the critical 'must_reside_in' requirement: program requires Multnomah County residence, but zip code 97204 is in Portland/Multnomah (which satisfies this), yet the reasoning never states residency was checked against the program's geographic requirement.
- Judge failure: portland-rides-ebike: Determination marked eligible without confirming the applicant meets the age minimum (18+), which cannot be verified from intake data and is a hard eligibility requirement, not a discretionary factor like random selection.

### kids-credit-no-income

#### kids-credit-no-income (run 1)

- Judge failure: school-meals: The reasoning contradicts the program definition: Child Nutrition Programs do not require children to be enrolled in school; they cover children under 18 regardless of school status, and eligibility is determined by income and age alone.
- Judge failure: sun-service-system: Reasoning attributes a requirement to the program ('family connections to food, energy help') that does not appear in the program definition, and the determination hinges on this unverified attribute rather than the stated eligibility criteria.
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but provides no calculation showing annual income of $0 meets the 135% FPL threshold ($36,882 for 3-person household); also estimated_annual_value of $291 contradicts program's stated max of $291/year ($24.25/month × 12) which should be the ceiling, not a typical estimate.
- Judge failure: trimet-low-income-fare: The determination applies the program to a household with no member aged 18–64, but the program requires age_min: 18 and age_max: 64; the two children are ages 1 and 3, and no adult age is recorded in the intake.
- Judge failure: pdx-parks-access-discount: The reasoning claims a $200 youth camp costs $20 at 90% discount, but 90% of $200 is $20 off (leaving $180 cost), not a $20 final price; the program's official example shows 75% off on a $200 camp costs $50, which contradicts the 90% discount tier being applied here.

#### kids-credit-no-income (run 2)

- Dollar violation: ohp: $12000 outside [$3000–$6000]
- Judge failure: sun-service-system: Zip code 97233 is in Portland/Multnomah County per reference tables, but the program requires 'must_reside_in: multnomah' and the reasoning does not verify the critical requirement that 'Child must attend or live near a SUN school.'
- Judge failure: advsd: Reasoning does not address the geographic requirement (must reside in Multnomah County); household zip code 97233 is in Portland/Multnomah, but this was never verified in the determination.
- Judge failure: lifeline: Annual income is $0, which is at or below 135% FPL ($36,882 for 3-person household), so income-based qualification is correct, but reasoning states 'Qualifies by income' without acknowledging that $0 income trivially satisfies the threshold and provides no meaningful justification.
- Judge failure: trimet-low-income-fare: Program requires applicant age 18–64, but household has only two children ages 1 and 3; no adult applicant age is documented in the intake.
- Judge failure: pdx-parks-access-discount: Reasoning does not explain why the household qualifies; it jumps to a discount tier choice without affirming residency in Portland or income eligibility against the program's $58,000 guideline for a 3-person family.

#### kids-credit-no-income (run 3)

- Judge failure: sun-service-system: Reasoning assumes SUN Community Schools offers energy bill assistance, but the program definition provided contains no such requirement or service description.
- Judge failure: advsd: Household is in zip 97233 (Portland), but program requires residency in Multnomah County only; the reasoning does not address the geographic requirement or verify that the household qualifies for the prioritized services (60+, disability, or veteran status—none of which apply here).
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but provides no calculation showing annual income of $0 meets the 135% FPL threshold of $36,882 for a 3-person household; this is not affirmatively contradicted (income $0 does qualify), but the reasoning omits the actual basis for the eligibility decision.
