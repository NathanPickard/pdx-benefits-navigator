# Eval Report

- Date: 2026-12-03T00:13:53.356Z
- Eligibility model: claude-sonnet-5-5
- Effort: low
- Judge model: claude-haiku-4-5-20251001
- Git SHA: 7977a1e
- Runs per case: 3
- Cases: 14

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 1.00 | 1.00 | 1.00 | 100% | 50% | 88% |  |
| maria (run 2) | 1.00 | 1.00 | 1.00 | 100% | 50% | 79% |  |
| maria (run 3) | 1.00 | 1.00 | 1.00 | 100% | 50% | 86% |  |
| james (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 85% |  |
| james (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 85% |  |
| james (run 3) | 1.00 | 1.00 | 1.00 | 100% | 0% | 86% |  |
| rose (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 77% |  |
| rose (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 77% |  |
| rose (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 85% |  |
| cliff-snap-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 93% |  |
| cliff-snap-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 83% |  |
| cliff-snap-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 77% |  |
| cliff-snap-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-snap-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| cliff-snap-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 71% |  |
| cliff-ohp-under (run 1) | 0.94 | 1.00 | 0.89 | 100% | — | 83% | unstable |
| cliff-ohp-under (run 2) | 0.94 | 1.00 | 0.89 | 100% | — | 100% | unstable |
| cliff-ohp-under (run 3) | 0.94 | 1.00 | 0.89 | 100% | — | 91% | unstable |
| cliff-ohp-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 100% | unstable |
| cliff-ohp-over (run 2) | 0.94 | 0.89 | 1.00 | 92% | — | 83% | unstable |
| cliff-ohp-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 82% | unstable |
| zip-gresham (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 54% |  |
| zip-gresham (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| zip-gresham (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 55% |  |
| rent-increase-9pct (run 1) | 0.96 | 1.00 | 0.92 | 100% | — | 87% | unstable |
| rent-increase-9pct (run 2) | 1.00 | 1.00 | 1.00 | 94% | — | 71% | unstable |
| rent-increase-9pct (run 3) | 0.96 | 1.00 | 0.92 | 93% | — | 86% | unstable |
| eviction-notice (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 93% |  |
| eviction-notice (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 88% |  |
| eviction-notice (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 87% |  |
| veteran-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| veteran-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| veteran-renter (run 3) | 1.00 | 1.00 | 1.00 | 92% | — | 92% |  |
| senior-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 64% |  |
| senior-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 75% |  |
| senior-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| pregnant-household (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| pregnant-household (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 91% |  |
| pregnant-household (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| unhoused (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 86% | unstable |
| unhoused (run 2) | 1.00 | 1.00 | 1.00 | 91% | — | 73% | unstable |
| unhoused (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 86% | unstable |
| Aggregate | 0.99 | 1.00 | 0.99 | 100% | 83% | 83% |  |

## Speed and tokens

Analysis requests only, retries included. The judge is not counted, and neither are analyses that failed.

| case | seconds | requests | input | cache write | cache read | output |
| --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 63.7 | 1 | 220 | 25637 | 0 | 10502 |
| maria (run 2) | 37.4 | 1 | 220 | 0 | 25637 | 6916 |
| maria (run 3) | 59.8 | 1 | 220 | 0 | 25637 | 9871 |
| james (run 1) | 53.0 | 1 | 189 | 0 | 25637 | 9198 |
| james (run 2) | 53.7 | 1 | 189 | 0 | 25637 | 9084 |
| james (run 3) | 51.0 | 1 | 189 | 0 | 25637 | 8791 |
| rose (run 1) | 57.9 | 1 | 175 | 0 | 25637 | 9628 |
| rose (run 2) | 59.0 | 1 | 175 | 0 | 25637 | 9787 |
| rose (run 3) | 53.6 | 1 | 175 | 0 | 25637 | 9050 |
| cliff-snap-under (run 1) | 61.5 | 1 | 198 | 0 | 25637 | 10017 |
| cliff-snap-under (run 2) | 60.6 | 1 | 198 | 0 | 25637 | 9928 |
| cliff-snap-under (run 3) | 55.3 | 1 | 198 | 0 | 25637 | 9281 |
| cliff-snap-over (run 1) | 57.1 | 1 | 198 | 0 | 25637 | 9655 |
| cliff-snap-over (run 2) | 66.2 | 1 | 198 | 0 | 25637 | 10551 |
| cliff-snap-over (run 3) | 63.1 | 1 | 198 | 0 | 25637 | 10258 |
| cliff-ohp-under (run 1) | 34.5 | 1 | 192 | 0 | 25637 | 6173 |
| cliff-ohp-under (run 2) | 35.3 | 1 | 192 | 0 | 25637 | 6248 |
| cliff-ohp-under (run 3) | 40.4 | 2 | 384 | 0 | 51274 | 6904 |
| cliff-ohp-over (run 1) | 35.2 | 1 | 192 | 0 | 25637 | 6558 |
| cliff-ohp-over (run 2) | 33.5 | 1 | 192 | 0 | 25637 | 6394 |
| cliff-ohp-over (run 3) | 35.0 | 1 | 192 | 0 | 25637 | 6429 |
| zip-gresham (run 1) | 51.9 | 1 | 220 | 0 | 25637 | 8949 |
| zip-gresham (run 2) | 59.4 | 1 | 220 | 0 | 25637 | 9873 |
| zip-gresham (run 3) | 52.0 | 1 | 220 | 0 | 25637 | 8958 |
| rent-increase-9pct (run 1) | 36.1 | 1 | 216 | 0 | 25637 | 6514 |
| rent-increase-9pct (run 2) | 36.7 | 1 | 216 | 0 | 25637 | 6653 |
| rent-increase-9pct (run 3) | 35.9 | 1 | 216 | 0 | 25637 | 6578 |
| eviction-notice (run 1) | 60.3 | 1 | 198 | 0 | 25637 | 9878 |
| eviction-notice (run 2) | 62.8 | 1 | 198 | 0 | 25637 | 10401 |
| eviction-notice (run 3) | 56.5 | 1 | 198 | 0 | 25637 | 9468 |
| veteran-renter (run 1) | 37.8 | 1 | 192 | 0 | 25637 | 6768 |
| veteran-renter (run 2) | 58.8 | 1 | 192 | 0 | 25637 | 9710 |
| veteran-renter (run 3) | 36.3 | 1 | 192 | 0 | 25637 | 6511 |
| senior-renter (run 1) | 48.8 | 1 | 189 | 0 | 25637 | 8339 |
| senior-renter (run 2) | 49.3 | 1 | 189 | 0 | 25637 | 8386 |
| senior-renter (run 3) | 47.9 | 1 | 189 | 0 | 25637 | 7946 |
| pregnant-household (run 1) | 55.1 | 1 | 192 | 0 | 25637 | 9176 |
| pregnant-household (run 2) | 51.8 | 1 | 192 | 0 | 25637 | 8920 |
| pregnant-household (run 3) | 56.1 | 1 | 192 | 0 | 25637 | 9492 |
| unhoused (run 1) | 34.7 | 1 | 193 | 0 | 25637 | 6258 |
| unhoused (run 2) | 49.9 | 1 | 193 | 0 | 25637 | 8158 |
| unhoused (run 3) | 34.4 | 1 | 193 | 0 | 25637 | 6083 |
| Mean | 49.5 | 1.02 | 202 | 610 | 25637 | 8434 |

## Failures

### maria

#### maria (run 1)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: The reasoning states adults are 'slightly over the 138% limit' but household income of $48,000 is well below the 138% FPL threshold of $45,540 for a 4-person household, making adults eligible; the determination contradicts its own stated reasoning.
- Judge failure: school-meals: The reasoning states income is 'below the 185% reduced-price level' but household income of $48,000 exceeds 185% FPL for a 4-person household ($61,050), contradicting the stated basis for eligibility.

#### maria (run 2)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: snap: Monthly income calculation is wrong: $48,000/year ÷ 12 = $4,000/month, but the limit stated ($5,501/month) applies to a household of 4 per Oregon SNAP rules ($3,607 for 2 + $947×2), making the household eligible on gross income, yet the reasoning contradicts itself by then stating net income at 145% FPL without explaining how net income was derived or whether it exceeds the net-income test.
- Judge failure: ohp: The reasoning contradicts the program definition: OHP eligibility is household-based, not per-person; if any household member qualifies, the entire household is eligible for full OHP coverage, not 'child coverage only.'
- Judge failure: pdx-renter-relocation: Determination does not verify the three mandatory eligibility requirements: landlord ownership of 2+ units, tenant's written demand within 45 days, and residence in Portland (zip 97218 is confirmed, but landlord and demand status are not addressed).
- Unjudged: 2

#### maria (run 3)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: The reasoning states adults are 'slightly over the 138% FPL adult limit' but does not verify this against the reference tables; at $48,000 for a 4-person household, the adult income limit is 138% × $33,000 = $45,540, so the household exceeds it by ~$2,460, which is material, not slight, and the determination's confidence and stated value do not reflect this income barrier.
- Judge failure: nw-natural-bill-discount: Reasoning states a '30% discount tier' but program's benefit schedule shows 30% applies only to Oregon income $36,909–$55,362; household's $48,000 income falls in that range, so 30% is correct, but the reasoning omits the income verification against the 60% SMI ceiling ($77,550 for 4-person household) and does not confirm NW Natural customer status from intake.
- Unjudged: 2

### james

#### james (run 1)

- Judge failure: lifeline: Reasoning states applicant 'qualifies by income' but household annual income is $0, which is at or below 135% FPL ($21,546 for 1-person), yet the determination does not affirmatively establish whether the applicant is enrolled in a qualifying program (SNAP, Medicaid/OHP, SSI, etc.) — the reasoning hedges with 'would also qualify' rather than confirming actual enrollment.
- Judge failure: trimet-low-income-fare: Reasoning states 'Income qualifies' but household annual income is $0, which requires verification against the 200% FPL limit ($31,920 for 1-person); the determination assumes SNAP or OHP enrollment without evidence in the intake data.
- Unjudged: 1

#### james (run 2)

- Judge failure: lifeline: Reasoning states 'Income route is met' but household annual income is $0, which is at or below 135% FPL ($21,546 for 1-person), so this is correct—but the reasoning does not explain which route was actually used (income vs. qualifying program enrollment) or provide the income calculation that supports the conclusion.
- Judge failure: trimet-low-income-fare: Reasoning states 'Age is not in the intake but most likely fits' — but program requires age 18–64, and without age data, eligibility cannot be affirmatively determined; the hedged assumption does not satisfy the age requirement.
- Unjudged: 1

#### james (run 3)

- Confidence disagreement: veterans-prop-tax-exempt: expected high/medium, got low
- Judge failure: advsd: Applicant's zip code 97203 is in Portland/Multnomah County, but the program requires residence in 'multnomah' and the reasoning does not address the geographic eligibility requirement or confirm the applicant meets it.
- Judge failure: lifeline: Reasoning states household 'qualifies by income' but household annual income is $0, which at 135% FPL ($21,546 for 1-person) should be eligible, yet the stated ground of qualification contradicts the actual income-based analysis required.

### rose

#### rose (run 1)

- Judge failure: nw-natural-bill-discount: Reasoning states a 50% discount tier, but the household income of $21,600 falls in the Oregon tier of $18,455–$36,908 which yields 50% discount—this is correct, but the reasoning does not affirmatively state or verify that income is under the 60% SMI ceiling ($40,326 for 1-person), which is the actual eligibility gate; the discount tier alone does not establish eligibility.
- Judge failure: cep-weatherization: Applicant's income ($21,600) exceeds 50% AMI limit ($44,950) for a 1-person household; reasoning contradicts the reference table by not applying the correct income threshold.
- Judge failure: trimet-low-income-fare: Reasoning contradicts household facts: the intake shows has_senior_in_household: true and employment_status: retired, but the determination applies the 18-64 age rule without acknowledging the program's separate senior pathway or addressing the apparent age contradiction.

#### rose (run 2)

- Judge failure: ohp: The reasoning contradicts the program definition: OHP eligibility for adults is 138% FPL, but the program data states income_max_pct_fpl is 200%, which should be the controlling threshold, not 138%.
- Judge failure: cep-weatherization: Reasoning does not affirmatively establish that applicant meets the age 55+ or disability requirement; intake shows has_disability: false and no age data, yet determination says 'Verify age 55+' rather than noting this as a missing eligibility gate.
- Judge failure: trimet-low-income-fare: Reasoning does not address that applicant is retired with age unknown (no age field in intake), yet program requires age 18–64 for income-based route and separately qualifies seniors 65+ without income verification; determination cannot affirmatively establish which pathway applies without confirmed age.

#### rose (run 3)

- Judge failure: lifeline: The reasoning assumes qualification through an unverified enrollment route (SNAP/OHP) rather than evaluating the stated income-based eligibility path, which is verifiable from intake data.
- Judge failure: trimet-low-income-fare: Reasoning ignores that household has a senior (has_senior_in_household: true) and program explicitly states 'Seniors 65+ qualify separately without income verification,' yet determination does not apply this rule or explain how eligibility was determined for a senior household.

### cliff-snap-under

#### cliff-snap-under (run 1)

- Judge failure: trimet-low-income-fare: Reasoning fails to verify that the household resides in Multnomah County (program requires must_reside_in Multnomah), and the zip code 97206 location was not explicitly confirmed against the reference tables.
- Unjudged: 1

#### cliff-snap-under (run 2)

- Judge failure: advsd: The determination does not verify residency in Multnomah County (program explicitly requires 'must_reside_in: [multnomah]'), and zip 97206 is in Portland/Multnomah, but the reasoning never confirms this required eligibility criterion.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County, which the program explicitly requires ('must_reside_in': ['multnomah']); zip code 97206 is in Multnomah County but household's county of residence is not stated in intake or checked in reasoning.
- Unjudged: 3

#### cliff-snap-under (run 3)

- Judge failure: ohp: Reasoning applies only the adult 138% FPL limit ($37,782 for 3-person household) but ignores that children in the household have a separate, higher limit of 305% FPL ($83,326), which creates ambiguity about which standard was actually applied to determine eligibility.
- Judge failure: nw-natural-bill-discount: Reasoning cites Oregon benefit schedule tier ($18,455–$36,908 for 50% discount) but does not verify that household income of $35,000 is actually below the 60% SMI ceiling of $65,142 for a 3-person household, nor does it confirm NW Natural customer status.
- Judge failure: advsd: Household is in zip code 97206 (Portland), but program requires residence in Multnomah County only; the reasoning does not address the geographic eligibility requirement.
- Unjudged: 2

### cliff-snap-over

#### cliff-snap-over (run 1)

- Judge failure: advsd: Household resides in zip 97206 (Portland), but program requires residence in Multnomah County only; the reasoning does not address the geographic eligibility requirement.
- Unjudged: 3

#### cliff-snap-over (run 2)

- Judge failure: school-meals: Program eligibility is 185% FPL (not 130%), and reasoning references 130% FPL which is not part of this program's definition.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively verify income eligibility; it assumes SNAP or OHP enrollment without confirmation in the intake data, and fails to calculate the actual income limit (200% FPL for 3-person = $54,640) against the stated annual income of $36,000.
- Unjudged: 4

#### cliff-snap-over (run 3)

- Judge failure: ohp: The reasoning evaluates only the adult threshold (138% FPL) and child threshold (305% FPL) separately, but Oregon Health Plan eligibility requires EACH household member to meet their respective category limit; the determination does not confirm that all three household members (2 adults + 1 child) each satisfy their applicable thresholds.
- Judge failure: nw-natural-bill-discount: Reasoning cites Oregon benefit schedule ($18,455–$36,908 at 50% discount) but household income of $36,000 falls in the $36,909–$55,362 band (30% discount), not the 50% band; the stated discount percentage contradicts the program's benefit schedule.
- Judge failure: advsd: Determination does not verify that household resides in Multnomah County, which is a must-reside-in requirement; zip code 97206 is in Portland/Multnomah, but the reasoning never confirms this eligibility gate.
- Judge failure: trimet-low-income-fare: Reasoning states "SNAP or OHP enrollment also verifies eligibility" but does not confirm household actually has such enrollment; intake contains no such data, making this an unsubstantiated eligibility claim.
- Unjudged: 1

### cliff-ohp-under

#### cliff-ohp-under (run 1)

- False negative: ohp
- Judge failure: nw-natural-bill-discount: Reasoning references a '50% tier' that does not exist in the program's benefit schedule; the schedule uses SMI bands with specific dollar thresholds and corresponding discount percentages (85%, 50%, 30%, 15%), not percentage-of-SMI tiers.
- Judge failure: lifeline: The reasoning contradicts the program definition by treating enrollment in qualifying programs as an alternative path when the household's income already exceeds the 135% FPL threshold, making them ineligible under the stated either/or requirement.

#### cliff-ohp-under (run 2)

- False negative: ohp

#### cliff-ohp-under (run 3)

- False negative: ohp
- Judge failure: nw-natural-bill-discount: Reasoning states household falls in 50% discount tier, but $21,800 income falls in Oregon's $18,455–$36,908 band (50% discount), yet does not qualify under the 60% SMI income limit of $40,326 for a 1-person household—the program requires both SMI eligibility AND NW Natural customer status, neither of which is confirmed in the reasoning.

### cliff-ohp-over

#### cliff-ohp-over (run 2)

- False positive: ohp
- Dollar violation: ohp: $0 outside [$3000–$6000]
- Judge failure: ohp: Reasoning states applicant is ineligible due to income exceeding 138% FPL limit ($22,025), but the program definition specifies 200% FPL as the ceiling ($31,920 for 1 person), not 138%—the 138% threshold applies only to a subset of adults under Oregon's tiered system, not as the universal OHP adult limit.
- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies for the 50% discount tier ($18,455–$36,908), but household income of $22,300 falls in the Oregon benefit schedule band of $18,455–$36,908, which corresponds to a 50% discount—this is correct; however, the determination does not verify the SMI income ceiling ($40,326 for 1-person) has been checked, and while $22,300 passes that check, the reasoning omits confirmation of the mandatory SMI-based eligibility gate required by the program definition.

#### cliff-ohp-over (run 3)

- Judge failure: oregon-eitc: Determination contradicts program definition: Oregon EIC requires children under 6 for Kids' Credit eligibility, and this household has zero children; the reasoning does not address whether a childless worker qualifies for Oregon EIC at all.
- Judge failure: lifeline: The reasoning states income is above 135% FPL ($21,546), but 135% of the 2026 FPL for 1-person household is $21,546, and the applicant's income of $22,300 exceeds this threshold, making income-based qualification unavailable.
- Unjudged: 1

### zip-gresham

#### zip-gresham (run 1)

- Judge failure: erdc: Copay calculation contradicts the benefit schedule: family of 4 at $3,333/month income falls in the $2,750–$4,124.99 range (copay $5), but the reasoning states copay would 'likely be about $5/month' without definitively confirming it matches the schedule—more critically, the monthly income of $3,333 is correct ($40,000/12) and does fall in that bracket, so the $5 copay is accurate, but the phrasing 'likely be about' hedges a value that the table defines precisely.
- Judge failure: wic: Determination does not verify residency in Oregon (zip 97030 is not listed as Oregon) and does not confirm household meets income limit for WIC (no income-to-FPL calculation shown).
- Judge failure: school-meals: Reasoning states 'school-age child' (singular) but household has 2 children ages 4 and 7; both are under 18 and potentially eligible, not just one.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County; program requires residence in Multnomah County.
- Judge failure: advsd: Household zip code 97030 is not in Multnomah County; program requires residency in Multnomah.
- Judge failure: trimet-low-income-fare: Zip code 97030 (Troutdale) is in Clackamas County, not Multnomah County, which the program requires as must_reside_in.
- Unjudged: 1

#### zip-gresham (run 2)

- Judge failure: ohp: Reasoning does not show income comparison to actual FPL-based limits; 40% FPL for a 4-person household ($13,200) is below the stated adult limit (138% FPL = $45,540) and child limit (305% FPL = $100,650), but the determination omits the numerical verification required to support the eligibility conclusion.
- Judge failure: erdc: Monthly income stated as $3,333 contradicts annual income of $40,000 (which equals $3,333/month), but the copay table for Family of 4 at that income level ($3,333/month = $40,000/year) falls in the $2,750–$4,124.99 range, which requires a $5 copay — this is internally consistent, but the determination does not verify eligibility against the 200% FPL income limit (200% of $33,000 = $66,000); at $40,000 the household IS eligible by income, so the reasoning is sound but incomplete in not explicitly confirming the FPL test.
- Judge failure: advsd: Zip code 97030 is not in Multnomah County; the program requires residence in Multnomah, and this household does not meet that requirement.
- Judge failure: trimet-low-income-fare: Zip code 97030 (Troutdale) is in Clackamas County, not Multnomah County; program eligibility requires residency in Multnomah County.
- Unjudged: 1

#### zip-gresham (run 3)

- Judge failure: nw-natural-bill-discount: Reasoning states a 30% discount tier for income $36,909–$55,362, but the program table shows this tier applies only to Oregon income $36,909–$55,362 with a 30% discount; the household's $40,000 income falls in that range, so the discount percentage is correct, but the reasoning omits that this requires NW Natural customer status (unverified in intake) and incorrectly conditions eligibility on 'if you heat with NW Natural gas' rather than stating it as a separate requirement.
- Judge failure: sun-service-system: ZIP 97030 is in Gresham, not in Multnomah County (the required residence), so the household does not meet the must_reside_in requirement.
- Judge failure: advsd: Household zip code 97030 is not in Multnomah County; program requires residency in Multnomah.
- Judge failure: lifeline: The reasoning claims the household 'likely qualifies via OHP or SNAP' but provides no factual basis; the intake contains no enrollment data for these programs, and the determination should rest solely on the stated income test (135% FPL) or documented program enrollment, not speculation.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively establish that household income ($40,000) qualifies under the 200% FPL limit ($66,000 for 4-person household); instead it hedges on SNAP/OHP enrollment as an alternative path, which is unverifiable from the intake.
- Unjudged: 3

### rent-increase-9pct

#### rent-increase-9pct (run 1)

- False negative: oregon-eitc
- Judge failure: school-meals: Reasoning states income is 'about 120% FPL' but program requires 185% FPL; actual income ($26,000) is 120% FPL for a 2-person household ($21,640 × 1.85 = $40,036 threshold), so applicant does not meet the 185% FPL eligibility ceiling.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify income against the 200% FPL limit ($43,280 for 2-person household); household income of $26,000 is eligible but the determination does not confirm this critical check.

#### rent-increase-9pct (run 2)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: ohp: Reasoning states adult is under 138% FPL, but $26,000 annual income for a 2-person household exceeds 138% FPL ($29,923) and even exceeds 200% FPL ($43,280); the adult does not qualify under the stated threshold.
- Judge failure: oregon-eitc: Oregon Kids Credit requires children under 6; the household has only a 10-year-old, so Kids Credit eligibility is correctly rejected, but the reasoning does not address whether Oregon EIC itself has been verified against the program's stated requirements (employment, Oregon residency, tax filing), and conflates federal EITC with Oregon EIC without establishing Oregon program eligibility.
- Judge failure: advsd: Determination does not verify residency in Multnomah County, which is a must-have requirement; zip code 97202 is listed as Portland/Multnomah, but the reasoning never confirms this eligibility gate.
- Judge failure: trimet-low-income-fare: Program requires residency in Multnomah County; zip 97202 is Portland (Multnomah) but reasoning does not verify county residency, and program explicitly states 'must_reside_in: [multnomah]' as a requirement.
- Unjudged: 2

#### rent-increase-9pct (run 3)

- False negative: oregon-eitc
- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: ohp: The reasoning applies separate FPL thresholds (138% for adults, 305% for children) but OHP eligibility requires checking household income against a single limit; the program's stated requirements do not specify per-category assessment of a 2-person household with 1 child.
- Judge failure: trimet-low-income-fare: Reasoning asserts SNAP or OHP enrollment satisfies income verification, but household facts show no enrollment status data was collected; the intake form has no field for benefits enrollment, making this an unverifiable assumption rather than an affirmative finding.
- Unjudged: 1

### eviction-notice

#### eviction-notice (run 1)

- Judge failure: erdc: Monthly income calculation ($2,667) does not match annual income ($32,000 ÷ 12 = $2,666.67); more critically, the copay band cited ($2,277–$3,414.99) contradicts the benefit schedule, which shows Family of 3 in that range has a $5 copay only for income $2,277–$3,414.99, but $32,000 annual ($2,667/month) falls in the $3,415–$3,984.99 band ($10 copay), not the $5 band.
- Unjudged: 2

#### eviction-notice (run 2)

- Judge failure: school-meals: Reasoning does not reference the required income eligibility calculation against 185% FPL for a 3-person household ($50,542), nor does it verify the child is under 18 or that Oregon residence is confirmed.
- Judge failure: advsd: The determination does not verify that the household resides in Multnomah County, which is an explicit must_reside_in requirement; zip code 97216 is in Portland/Multnomah, but the reasoning never confirms this.
- Unjudged: 1

#### eviction-notice (run 3)

- Judge failure: pdx-renter-relocation: The reasoning states 'No rent increase over 10% was reported' but the program definition requires either a >10% rent increase OR no-cause termination as the triggering event; the determination should not assume the rent increase was absent when the intake provides no rent-increase field.
- Judge failure: trimet-low-income-fare: Reasoning states "Age needs confirming" but the program requires applicant age 18–64; household has only one child (age 6) and two adults of unknown age, making eligibility determination impossible without adult ages.
- Unjudged: 2

### veteran-renter

#### veteran-renter (run 1)

- Judge failure: ohp: The reasoning states the adult limit is 138% FPL, but the program definition specifies income_max_pct_fpl of 200%, making the correct limit 200% FPL ($31,920), not 138% FPL.
- Judge failure: advsd: Household zip code 97209 is in Portland/Multnomah County (eligible), but the program requires residence in 'multnomah' and the reasoning does not verify this geographic requirement was checked.
- Unjudged: 1

#### veteran-renter (run 2)

- Judge failure: nw-natural-bill-discount: Reasoning states income qualifies for '85% discount tier' but $18,000 annual income falls in the Oregon $18,455-or-less band; the determination should reference the specific SMI income limit of $40,326 for 1-person households to support eligibility, not just the discount percentage.

#### veteran-renter (run 3)

- Dollar violation: oregon-eitc: $50 outside [$500–$4000]
- Judge failure: lifeline: Reasoning states income qualifies but provides no calculation; 135% FPL for 1-person is $21,546, and $18,000 income is below that threshold, so income-based route is valid, but the determination omits this arithmetic and does not identify which qualifying program (Veterans Pension, SNAP, Medicaid/OHP, SSI, etc.) the veteran applicant is enrolled in to justify the alternative route.

### senior-renter

#### senior-renter (run 1)

- Judge failure: nw-natural-bill-discount: Applicant's income of $19,000 falls in the Oregon 50% discount band ($18,455–$36,908), but the reasoning does not confirm NW Natural customer status, which is a mandatory requirement.
- Judge failure: transportation-wallet: Determination does not verify income eligibility (19000 vs. 200% FPL limit of 31920) or residence in Portland (97211 is eligible but not confirmed in reasoning).
- Judge failure: advsd: Reasoning does not verify residency in Multnomah County; zip code 97211 is in Portland/Multnomah, but the determination cites only the helpline being 'open to all' and presence of a senior, without confirming the mandatory residency requirement.
- Judge failure: trimet-low-income-fare: Reasoning claims applicant qualifies via income route for ages 18-64, but household has a senior (age 65+) and no age data for the primary applicant; the program's age_max is 64, which contradicts eligibility for anyone 65+.
- Unjudged: 1

#### senior-renter (run 2)

- Judge failure: ohp: The reasoning applies 138% FPL (a children/pregnant person threshold) to an adult; OHP adults are eligible at 138% FPL per the program definition, but the reasoning does not explicitly state this or verify the household qualifies under the correct adult threshold.
- Judge failure: advsd: Reasoning does not verify residency in Multnomah County, which is an explicit must_reside_in requirement; zip code 97211 is in Portland/Multnomah (per reference tables), but the determination never confirms this.
- Judge failure: trimet-low-income-fare: Program eligibility requires age 18-64, but reasoning suggests a senior (65+) qualifies through a separate pathway; the intake shows 'has_senior_in_household: true' but no age field, creating an unresolved contradiction with the program's explicit age_max: 64 for the main pathway.

#### senior-renter (run 3)

- Judge failure: advsd: Reasoning does not verify that the household resides in Multnomah County, which is a required eligibility criterion for the ADRC program.
- Judge failure: trimet-low-income-fare: Reasoning contradicts program definition: age_max is 64, so applicant with senior in household cannot qualify under the main income-based pathway; seniors 65+ are described as qualifying 'separately' via a different program tier, not this one.

### pregnant-household

#### pregnant-household (run 1)

- Judge failure: ohp: The reasoning contradicts the program definition: OHP uses 190% FPL for pregnant individuals, not a household-size-based calculation that counts the unborn child.
- Judge failure: advsd: Zip code 97217 is in Portland/Multnomah County, but the determination does not verify residency in Multnomah County, which is an explicit eligibility requirement.
- Unjudged: 1

#### pregnant-household (run 2)

- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97217 is in Portland/Multnomah, but the reasoning never confirms the must-reside-in requirement was checked.
- Unjudged: 2

#### pregnant-household (run 3)

- Unjudged: 1

### unhoused

#### unhoused (run 1)

- Judge failure: lifeline: Reasoning claims applicant qualifies via SNAP/OHP enrollment, but intake contains no data about SNAP or OHP enrollment status.
- Unjudged: 1

#### unhoused (run 2)

- Dollar violation: liheap-energy-trust: $0 outside [$300–$2000]
- Judge failure: pdx-water-fa: Reasoning attributes a requirement ('probably no water account') that contradicts the program's stated other_requirements, which allow eligibility via 'account holder OR have landlord verification'—not account-holder-only.
- Judge failure: liheap-energy-trust: Reasoning contradicts program definition: LIHEAP+Energy Trust Weatherization requires applicant to reside in Oregon; household zip 97204 is Portland OR (eligible location), but reasoning does not verify Oregon residency and instead invents a utility-account requirement not stated in the program definition.
- Judge failure: trimet-low-income-fare: Reasoning claims SNAP/OHP enrollment can verify income, but household facts show no enrollment in any qualifying program (SNAP, OHP, TANF, WIC, LIHEAP, free/reduced lunch, or HUD voucher).

#### unhoused (run 3)

- Judge failure: trimet-low-income-fare: Reasoning does not verify income against the 200% FPL limit ($31,920 for 1-person household); $6,000 annual income is well below this threshold and should be affirmatively stated, not hedged on missing age data.
- Unjudged: 1
