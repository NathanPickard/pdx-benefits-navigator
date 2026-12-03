# Eval Report

- Date: 2026-12-03T17:54:20.360Z
- Eligibility model: claude-sonnet-5-5
- Effort: low
- Judge model: claude-haiku-4-5-20251001
- Git SHA: e0e24cf
- Runs per case: 3
- Cases: 14

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 1.00 | 1.00 | 1.00 | 100% | 50% | 94% |  |
| maria (run 2) | 1.00 | 1.00 | 1.00 | 100% | 0% | 71% |  |
| maria (run 3) | 1.00 | 1.00 | 1.00 | 100% | 50% | 75% |  |
| james (run 1) | 1.00 | 1.00 | 1.00 | 100% | 0% | 77% |  |
| james (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 79% |  |
| james (run 3) | 1.00 | 1.00 | 1.00 | 100% | 0% | 86% |  |
| rose (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 62% |  |
| rose (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| rose (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-snap-under (run 1) | 1.00 | 1.00 | 1.00 | 100% | 100% | 71% |  |
| cliff-snap-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | 100% | 91% |  |
| cliff-snap-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | 100% | 79% |  |
| cliff-snap-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 79% |  |
| cliff-snap-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 73% |  |
| cliff-snap-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 73% |  |
| cliff-ohp-under (run 1) | 1.00 | 1.00 | 1.00 | 92% | — | 85% |  |
| cliff-ohp-under (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-ohp-under (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-ohp-over (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-ohp-over (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| cliff-ohp-over (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 75% |  |
| zip-gresham (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 58% |  |
| zip-gresham (run 2) | 1.00 | 1.00 | 1.00 | 93% | — | 73% |  |
| zip-gresham (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 67% |  |
| rent-increase-9pct (run 1) | 1.00 | 1.00 | 1.00 | 94% | — | 67% |  |
| rent-increase-9pct (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| rent-increase-9pct (run 3) | 1.00 | 1.00 | 1.00 | 94% | — | 64% |  |
| eviction-notice (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| eviction-notice (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| eviction-notice (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| veteran-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 77% |  |
| veteran-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| veteran-renter (run 3) | 1.00 | 1.00 | 1.00 | 92% | — | 69% |  |
| senior-renter (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| senior-renter (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| senior-renter (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 75% |  |
| pregnant-household (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 83% |  |
| pregnant-household (run 2) | 1.00 | 1.00 | 1.00 | 100% | — | 92% |  |
| pregnant-household (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 100% |  |
| unhoused (run 1) | 1.00 | 1.00 | 1.00 | 100% | — | 92% | unstable |
| unhoused (run 2) | 1.00 | 1.00 | 1.00 | 89% | — | 78% | unstable |
| unhoused (run 3) | 1.00 | 1.00 | 1.00 | 100% | — | 92% | unstable |
| Aggregate | 1.00 | 1.00 | 1.00 | 99% | 50% | 79% |  |

## Speed and tokens

Analysis requests only, retries included. The judge is not counted, and neither are analyses that failed.

| case | seconds | requests | input | cache write | cache read | output |
| --- | --- | --- | --- | --- | --- | --- |
| maria (run 1) | 40.3 | 1 | 220 | 25708 | 0 | 7137 |
| maria (run 2) | 57.3 | 1 | 220 | 0 | 25708 | 9643 |
| maria (run 3) | 39.6 | 1 | 220 | 0 | 25708 | 7206 |
| james (run 1) | 55.6 | 1 | 189 | 0 | 25708 | 9482 |
| james (run 2) | 49.1 | 1 | 189 | 0 | 25708 | 8356 |
| james (run 3) | 55.4 | 1 | 189 | 0 | 25708 | 9380 |
| rose (run 1) | 51.6 | 1 | 175 | 0 | 25708 | 8399 |
| rose (run 2) | 53.9 | 1 | 175 | 0 | 25708 | 9012 |
| rose (run 3) | 55.8 | 1 | 175 | 0 | 25708 | 9266 |
| cliff-snap-under (run 1) | 40.0 | 1 | 198 | 0 | 25708 | 6973 |
| cliff-snap-under (run 2) | 39.4 | 1 | 198 | 0 | 25708 | 6935 |
| cliff-snap-under (run 3) | 38.4 | 1 | 198 | 0 | 25708 | 6939 |
| cliff-snap-over (run 1) | 38.0 | 1 | 198 | 0 | 25708 | 6789 |
| cliff-snap-over (run 2) | 37.2 | 1 | 198 | 0 | 25708 | 6637 |
| cliff-snap-over (run 3) | 37.4 | 1 | 198 | 0 | 25708 | 6711 |
| cliff-ohp-under (run 1) | 34.5 | 1 | 192 | 0 | 25708 | 6044 |
| cliff-ohp-under (run 2) | 35.3 | 1 | 192 | 0 | 25708 | 6357 |
| cliff-ohp-under (run 3) | 37.0 | 1 | 192 | 0 | 25708 | 6482 |
| cliff-ohp-over (run 1) | 37.4 | 1 | 192 | 0 | 25708 | 6659 |
| cliff-ohp-over (run 2) | 36.2 | 1 | 192 | 0 | 25708 | 6774 |
| cliff-ohp-over (run 3) | 36.0 | 1 | 192 | 0 | 25708 | 6612 |
| zip-gresham (run 1) | 65.5 | 1 | 220 | 0 | 25708 | 10484 |
| zip-gresham (run 2) | 56.1 | 1 | 220 | 0 | 25708 | 9316 |
| zip-gresham (run 3) | 56.9 | 1 | 220 | 0 | 25708 | 9329 |
| rent-increase-9pct (run 1) | 39.3 | 1 | 216 | 0 | 25708 | 6984 |
| rent-increase-9pct (run 2) | 36.5 | 1 | 216 | 0 | 25708 | 6719 |
| rent-increase-9pct (run 3) | 37.9 | 1 | 216 | 0 | 25708 | 6870 |
| eviction-notice (run 1) | 42.0 | 1 | 198 | 0 | 25708 | 7507 |
| eviction-notice (run 2) | 40.4 | 1 | 198 | 0 | 25708 | 7091 |
| eviction-notice (run 3) | 40.1 | 1 | 198 | 25708 | 0 | 7010 |
| veteran-renter (run 1) | 36.2 | 1 | 192 | 25708 | 0 | 6391 |
| veteran-renter (run 2) | 35.7 | 1 | 192 | 0 | 25708 | 6370 |
| veteran-renter (run 3) | 37.6 | 1 | 192 | 0 | 25708 | 6727 |
| senior-renter (run 1) | 50.0 | 1 | 189 | 0 | 25708 | 8308 |
| senior-renter (run 2) | 34.8 | 1 | 189 | 0 | 25708 | 6205 |
| senior-renter (run 3) | 50.2 | 1 | 189 | 0 | 25708 | 8328 |
| pregnant-household (run 1) | 60.3 | 1 | 192 | 0 | 25708 | 9723 |
| pregnant-household (run 2) | 55.3 | 1 | 192 | 0 | 25708 | 9040 |
| pregnant-household (run 3) | 53.0 | 1 | 192 | 0 | 25708 | 8896 |
| unhoused (run 1) | 34.8 | 1 | 193 | 0 | 25708 | 5999 |
| unhoused (run 2) | 37.1 | 1 | 193 | 0 | 25708 | 6482 |
| unhoused (run 3) | 35.6 | 1 | 193 | 0 | 25708 | 6175 |
| Mean | 43.8 | 1 | 197 | 1836 | 23872 | 7565 |

## Failures

### maria

#### maria (run 1)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: The reasoning states adults at $48,000 are 'slightly above 138% FPL ($45,540)' but 138% FPL for a 4-person household is $45,540; the calculation appears to conflate household-level income with per-adult or partial FPL, and Oregon Health Plan eligibility requires meeting category-specific limits (138% for adults, 305% for children), not a household aggregate—the determination cannot be justified on the stated reasoning.

#### maria (run 2)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Confidence disagreement: school-meals: expected high, got medium
- Judge failure: pdx-renter-relocation: Determination does not verify that landlord owns 2+ rental units in Portland, tenant demanded payment in writing within 45 days, or that household resides in Portland—none of which are captured in the intake data.
- Judge failure: erdc: Monthly income of $4,000 falls in the Family of 4 income bracket $4,125–$4,812.99 (copay $10), not $2,750–$4,124.99 (copay $5).
- Judge failure: nw-natural-bill-discount: The determination states a '30% discount tier' but the program's benefit schedule shows 30% discount applies to Oregon income $36,909–$55,362; the household's $48,000 income falls in this band, so the discount percentage is correct, but the reasoning omits the income qualification check against the 60% SMI ceiling ($77,550 for 4-person household) and does not explain which tier applies or verify NW Natural customer status.
- Judge failure: trimet-low-income-fare: Reasoning does not verify that any household member is age 18–64; intake contains only children ages 5 and 8, with no adult age data provided.
- Unjudged: 2

#### maria (run 3)

- Confidence disagreement: pdx-renter-relocation: expected high, got medium
- Judge failure: ohp: Children's 305% FPL limit for a 4-person household is $100,650, not a basis for rejecting adults; the reasoning contradicts the program rule by suggesting children alone can qualify while implying adults do not, when OHP requires meeting the applicable tier for each individual member.
- Judge failure: erdc: Monthly income stated as $4,000 contradicts the household's annual income of $48,000 (which equals $4,000/month), but the copay band cited ($2,750–$4,124.99) is inconsistent with the actual monthly income of $4,000—the household falls in the next band ($4,125–$4,812.99 for Family of 4), which carries a $10 copay, not $5.
- Judge failure: nw-natural-bill-discount: The reasoning states a 30% discount tier, but the program's benefit schedule shows $48,000 falls in the Oregon 30% tier ($36,909–$55,362), which is correct; however, the determination does not verify NW Natural customer status, which is an explicit 'other_requirements' of the program, nor does it confirm the household is in Oregon (zip 97218 is Portland, OR, so this is consistent, but should be stated)—the main issue is the reasoning omits verification of the mandatory NW Natural customer requirement.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively confirm income qualification against the 200% FPL limit ($66,000 for 4-person household); household income of $48,000 qualifies but the determination provides no calculation showing this.

### james

#### james (run 1)

- Confidence disagreement: veterans-prop-tax-exempt: expected high/medium, got low
- Judge failure: pge-iqbd: Reasoning states income qualifies for 'top discount tier' but household annual income is $0, which is well below the 60% SMI ceiling of $40,326 for a 1-person household; the reasoning does not explain which tier applies or how $0 income maps to the stated $600 estimated value.
- Judge failure: lifeline: Reasoning states "Income qualifies directly" but household annual income is $0, which is at 0% FPL, well below the 135% FPL threshold ($21,546 for 1-person); this is consistent with eligibility, but the reasoning does not affirmatively explain why $0 income qualifies, nor does it reference enrollment in a qualifying program (SNAP, Medicaid/OHP, SSI, etc.) which the program requires as the alternative pathway—the reasoning is incomplete and does not justify the eligibility determination against the stated "EITHER/OR" requirement.
- Judge failure: trimet-low-income-fare: Reasoning states 'Income and residency qualify' but household annual income is $0, which is 0% of FPL (well below the 200% FPL ceiling of $31,920), and residency cannot be verified—zip 97203 is in Multnomah County/Portland, but the program requires residence 'in' Multnomah, and the reasoning does not affirmatively establish the applicant actually resides there or verify any income-qualifying program enrollment (SNAP, OHP, etc.).
- Unjudged: 1

#### james (run 2)

- Judge failure: pge-iqbd: Reasoning states income qualifies for 'top discount tier' but household income is $0, which is well below the 60% SMI ceiling of $40,326 for 1-person; this is lowest tier (15%), not top tier (80%).
- Judge failure: lifeline: Reasoning states 'qualifies by income' but household income is $0, which is below 135% FPL ($21,546 for 1-person), yet the determination provides no information about enrollment in qualifying programs (SNAP, Medicaid/OHP, SSI, etc.) required by the program's 'EITHER/OR' rule.
- Judge failure: trimet-low-income-fare: Reasoning states 'Income qualifies' but household annual income is $0, which is within the 200% FPL limit ($31,920 for 1-person); however, the program requires active enrollment in OHP/Medicaid, SNAP, TANF, WIC, LIHEAP, free/reduced lunch, or HUD Housing Choice Voucher for income verification, and the intake provides no evidence of any such enrollment—making income verification status unresolved, contradicting the affirmative 'Income qualifies' claim.

#### james (run 3)

- Confidence disagreement: veterans-prop-tax-exempt: expected high/medium, got low
- Judge failure: advsd: Household is in zip 97203 (Portland), but program requires residence in Multnomah County only; the reasoning does not address the geographic mismatch between the household's location and the stated eligibility requirement.
- Judge failure: trimet-low-income-fare: Reasoning states income qualifies, but household income is $0 and must be ≤200% FPL ($31,920); while $0 qualifies on income, the determination fails to note that the household's county of residence (zip 97203 = Multnomah County) satisfies the must_reside_in requirement, and critically omits verification of actual enrollment in SNAP/OHP/TANF/WIC/LIHEAP/free-reduced lunch/HUD voucher—none of which are captured in the intake data, making the eligibility determination incomplete without documented proof of one of these programs.

### rose

#### rose (run 1)

- Judge failure: nw-natural-bill-discount: Reasoning fails to verify the applicant meets the income ceiling of 60% Oregon SMI ($40,326 for 1-person household); it only applied the discount tier without confirming eligibility against the SMI income limit.
- Judge failure: cep-weatherization: Reasoning does not affirmatively establish that the applicant is 55 or older; the intake has no age field, yet the program requires 55+ and/or disability, and the applicant has no disability.
- Judge failure: advsd: Reasoning does not verify residency in Multnomah County; zip code 97266 is in Portland/Multnomah, but the determination provides no explicit confirmation of this required eligibility criterion.
- Judge failure: lifeline: Reasoning contradicts program rule: eligibility requires income at/below 135% FPL OR current enrollment in qualifying program, not prospective future enrollment.
- Judge failure: trimet-low-income-fare: Reasoning fails to identify the affirmative disqualification: applicant is age-ineligible (program requires age 18–64, but household has a senior and employment_status is 'retired'), and program definition states seniors 65+ qualify separately under different rules, not under the low-income income-based program being evaluated here.

#### rose (run 2)

- Judge failure: cep-weatherization: Reasoning states income is 'under 50% AMI' but $21,600 exceeds the 50% AMI limit of $44,950 for a 1-person household; it falls between 30% ($26,950) and 50% AMI, contradicting the stated income basis.
- Judge failure: advsd: Determination does not verify residency in Multnomah County; zip code 97266 is in Portland/Multnomah (per reference tables) but reasoning makes no explicit confirmation of this mandatory requirement.
- Judge failure: lifeline: Income of $21,600 is below 135% FPL limit ($21,546), so applicant qualifies by income alone; reasoning incorrectly states income is 'just over' the limit.
- Judge failure: trimet-low-income-fare: Reasoning does not address the age requirement (age_max: 64) which excludes seniors 65+, contradicting the claim that seniors qualify 'separately' under this specific program's eligibility rules.

#### rose (run 3)

- Judge failure: trimet-low-income-fare: Reasoning fails to verify the applicant's age; program requires age 18-64 for the low-income fare, but household has a senior (age 65+) and no age field in intake, making eligibility determination premature without age confirmation of the primary applicant.
- Unjudged: 1

### cliff-snap-under

#### cliff-snap-under (run 1)

- Judge failure: ohp: The reasoning cites 138% FPL as the threshold, but the program definition specifies different thresholds for adults (138% FPL) and children (305% FPL); the child's separate 305% FPL eligibility pathway was not evaluated.
- Judge failure: school-meals: Reasoning contains a mathematical contradiction: states $35,000 is 'just under' 185% FPL but then incorrectly compares it to 130% FPL ($35,516), which is illogical and confuses the calculation.
- Judge failure: advsd: Household zip code 97206 is in Portland/Multnomah County, but program eligibility requires residence in Multnomah County and the reasoning does not verify this geographic requirement.
- Judge failure: trimet-low-income-fare: Reasoning does not affirmatively verify income eligibility against the 200% FPL limit required by the program; a 3-person household at 200% FPL has a ceiling of $54,640, and the stated income of $35,000 is within that limit, but the reasoning provided makes no income calculation and relies instead on age-category reasoning that does not establish eligibility under the program's actual income requirement.
- Unjudged: 1

#### cliff-snap-under (run 2)

- Judge failure: ohp: Reasoning applies adult income limit (138% FPL) to a household with a child, but OHP requires checking children against 305% FPL separately; the determination does not clearly establish which household members qualify under which tier or how the mixed-age household's overall eligibility was determined.
- Unjudged: 4

#### cliff-snap-under (run 3)

- Judge failure: ohp: The reasoning applies 138% FPL (adult threshold) to the entire household including the child, but the program definition specifies different thresholds: Adults 138% FPL and Children 305% FPL, requiring separate evaluation by household member category.
- Judge failure: erdc: Monthly income calculation contradicts stated annual income: $35,000/year ÷ 12 = $2,916.67/month, not "about $2,917/month" as stated, but more critically the reasoning does not affirmatively verify the household meets the 200% FPL income limit for ERDC (3-person limit is $54,640; household at $35,000 is eligible), nor does it address whether employment-based childcare need is established by intake data.
- Judge failure: school-meals: Reasoning does not show actual income-to-FPL calculation required by program rules; no verification that $35,000 annual income is ≤185% FPL for 3-person household ($50,542 limit).
- Unjudged: 1

### cliff-snap-over

#### cliff-snap-over (run 1)

- Judge failure: ohp: The reasoning states the adult income limit is 138% FPL ($37,702 for a 3-person household), but 138% of the 3-person FPL ($27,320) is $37,701.60, which contradicts the program definition requiring separate evaluation of adults at 138% FPL and children at 305% FPL as distinct categories, not a combined household threshold.
- Judge failure: advsd: Determination does not verify residency in Multnomah County (zip 97206 is Portland/Multnomah, but reasoning does not confirm this required eligibility criterion).
- Judge failure: lifeline: The reasoning states income is 'just under 135% FPL ($36,882)' but the threshold for a 3-person household at 135% FPL is $36,882, and the applicant's actual income of $36,000 is below that threshold—the phrasing 'just under' is imprecise but not technically contradictory; however, the reasoning affirmatively claims 'SNAP/OHP enrollment also qualifies' without any evidence in the intake that the household is enrolled in these programs.
- Unjudged: 1

#### cliff-snap-over (run 2)

- Judge failure: ohp: The reasoning cites only the 138% adult limit ($37,702) but Oregon Health Plan requires separate evaluation: children qualify at 305% FPL ($83,326), not 138%, making the child easily eligible, yet the reasoning misapplies the adult threshold to a household with both adults and children without clarifying which category applies to whom.
- Judge failure: erdc: Reasoning states copay for family of 3 at $3,000/mo is about $5/month, but $36,000 annual income = $3,000/mo, which falls in the Family of 3, income $2,277–$3,414.99 band with a $5 copay; however, the stated monthly income is not clearly derived and the reasoning does not explicitly verify the household meets the 200% FPL income limit (200% of $27,320 = $54,640/year), which it does, so the copay figure itself is correct but the reasoning conflates annual and monthly income in a confusing way.
- Judge failure: school-meals: Reasoning does not show the required income-limit calculation (185% FPL for 3-person = $50,542; household income $36,000 is eligible) nor verification of Oregon residency from zip code 97206.
- Judge failure: advsd: Determination does not verify residency in Multnomah County, which is a must-have eligibility requirement for this program.

#### cliff-snap-over (run 3)

- Judge failure: ohp: The reasoning applies only the 138% FPL adult threshold and does not address the child's separate 305% FPL eligibility limit, which is the controlling threshold for this household with one child.
- Judge failure: school-meals: Reasoning states income is above 130% FPL ($35,516), but 130% FPL for a 3-person household is $35,516, and $36,000 exceeds this by only $484, making the claim that it is 'above 130% FPL' technically correct but the threshold cited (130%) contradicts the program's stated eligibility rule of 185% FPL with no mention of a 130% reduced-price tier in the program definition.
- Judge failure: advsd: Household is in zip code 97206 (Portland), but program requires residence in Multnomah County only; the reasoning does not address the geographic eligibility requirement.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County, which is an explicit program requirement; zip code 97206 is in Multnomah County but the determination never confirms this.

### cliff-ohp-under

#### cliff-ohp-under (run 1)

- Dollar violation: oregon-eitc: $100 outside [$500–$4000]
- Judge failure: ohp: The reasoning states the income threshold is 138% FPL ($22,025), but the program definition specifies 200% FPL for adults, which is $31,920 for a 1-person household.
- Judge failure: lifeline: Reasoning states income is 'slightly over 135% FPL' but household income of $21,800 is below the 135% FPL limit of $21,546 (135% × $15,960), making the applicant directly eligible by income alone without requiring SNAP or OHP enrollment.

#### cliff-ohp-under (run 2)

- Judge failure: lifeline: Reasoning asserts applicant 'likely qualifies for' SNAP or OHP without intake data supporting this, then bases eligibility on that unverified assumption rather than on stated income alone.
- Unjudged: 1

#### cliff-ohp-under (run 3)

- Judge failure: lifeline: Reasoning states income is 'slightly over 135% FPL' but household income of $21,800 is below the 135% FPL limit of $21,546 (135% × $15,960), making the applicant directly eligible by income alone without requiring assumed SNAP/OHP enrollment.

### cliff-ohp-over

#### cliff-ohp-over (run 1)

- Judge failure: lifeline: Reasoning contradicts household facts: intake shows no SNAP enrollment, only speculative assumption that SNAP 'would' be approved.

#### cliff-ohp-over (run 2)

- Judge failure: lifeline: Income of $22,300 is below 135% FPL ($21,546 = 135% × $15,960), so the household qualifies by income alone without requiring program enrollment; reasoning incorrectly states income is 'just above' the threshold.

#### cliff-ohp-over (run 3)

- Judge failure: oregon-eitc: Reasoning attributes a federal EITC phase-out rule to the Oregon EIC program, which is not stated in the program definition provided.
- Judge failure: nw-natural-bill-discount: Reasoning applies Oregon benefit schedule discount tier ($18,455–$36,908 for 50% discount) but does not verify applicant is in Oregon or confirm NW Natural customer status as required.
- Judge failure: lifeline: Reasoning assumes SNAP enrollment without evidence from intake; intake shows no SNAP status, making this an unverifiable contingent eligibility claim rather than a determination based on stated household facts.

### zip-gresham

#### zip-gresham (run 1)

- Judge failure: liheap-energy-trust: Reasoning fails to verify Oregon residency; zip code 97030 (Troutdale) is not listed as Oregon LIHEAP service area and eligibility determination does not confirm residence in Oregon.
- Judge failure: wic: WIC requires pregnant, postpartum, breastfeeding, OR child under 5; household has no pregnant/postpartum/breastfeeding adult documented, and reasoning does not establish that the 4-year-old alone satisfies the categorical requirement without an eligible adult participant.
- Judge failure: school-meals: Reasoning states 'school-age child' but household has two children ages 4 and 7; only the 7-year-old is typically school-age, and the program requires children under 18 (both qualify), but the reasoning mischaracterizes the household composition.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County; the program requires residence in Multnomah, but the reasoning does not acknowledge this residency failure.
- Judge failure: advsd: Zip code 97030 is not in Multnomah County; the program requires residence in Multnomah.
- Unjudged: 2

#### zip-gresham (run 2)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: wic: Reasoning fails to verify income eligibility against the 185% FPL limit for a 4-person household ($33,000 FPL → $61,050 ceiling); household income of $40,000 is eligible, but this was not checked or stated.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County; program requires residence in Multnomah County.
- Judge failure: advsd: Zip code 97030 is not in Multnomah County; the program requires residence in Multnomah, and the determination does not address this geographic requirement.
- Unjudged: 3

#### zip-gresham (run 3)

- Judge failure: ohp: The reasoning contradicts the program definition by applying only the adult FPL limit (138%) to evaluate a household with two children, ignoring that children qualify at 305% FPL and should be evaluated separately.
- Judge failure: wic: Reasoning fails to verify income eligibility against the 185% FPL limit ($61,050 for 4-person household); household income of $40,000 is eligible but was not checked.
- Judge failure: sun-service-system: Zip code 97030 is not in Multnomah County, which is a must-have requirement for SUN Community Schools eligibility.
- Judge failure: trimet-low-income-fare: Reasoning fails to verify the critical residency requirement: zip code 97030 is not in Multnomah County, and the program explicitly requires residence in Multnomah County.
- Unjudged: 2

### rent-increase-9pct

#### rent-increase-9pct (run 1)

- Dollar violation: erdc: $6000 outside [$8000–$18000]
- Judge failure: ohp: The reasoning attributes a 138% FPL adult limit to OHP, but OHP's program definition states children are eligible at 305% FPL and adults at 138% FPL with an overall income_max_pct_fpl of 200%, creating an inconsistency in how the limits should be applied; the reasoning also does not clearly establish which limit governs the household's eligibility.
- Judge failure: oregon-eitc: Reasoning attributes an Oregon Kids Credit calculation method (9% of federal EITC) that is not in the program definition, which specifies only that Kids' Credit applies to children under 6; the household's child is age 10, making them ineligible for that credit component.
- Judge failure: pdx-water-fa: Reasoning states 'single-family residential customers' but program definition contains no such requirement; also fails to verify zip code 97202 is in Portland or confirm income against correct AMI 60% limit ($61,620 for 2-person household).
- Judge failure: school-meals: Reasoning states income is 120% FPL, but 185% FPL is the actual program ceiling; the reasoning does not affirmatively establish that 26000 is within 185% FPL or verify Oregon residency via zip code.
- Judge failure: trimet-low-income-fare: Reasoning does not verify the applicant's age; program requires 18–64, but household intake contains no adult age field, only a child age (10).
- Unjudged: 1

#### rent-increase-9pct (run 2)

- Judge failure: snap: Reasoning states income is '120% FPL' but $26,000 annual income for a 2-person household is 200% FPL ($21,640 × 2 = $43,280 limit), not 120% FPL.
- Judge failure: ohp: The reasoning applies a single 138% FPL threshold to both adults and children, but OHP requires adults to meet 138% FPL and children to meet 305% FPL—separate thresholds that must be evaluated independently.
- Judge failure: oregon-eitc: Oregon EIC program requires children under 6 for Kids Credit; the determination correctly excludes Kids Credit but fails to verify the child-age requirement (10) against the program's eligibility rule, leaving unclear whether base EIC eligibility was properly assessed against program requirements.
- Judge failure: school-meals: Reasoning states income is '120% FPL' but actual income ($26,000) for a 2-person household is 120% of FPL ($21,640), not the basis for the eligibility determination, which requires 185% FPL ($40,084) — the reasoning contradicts the program's stated income_max_pct_fpl of 185.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County, which is an affirmative requirement; zip code 97202 is Portland/Multnomah, but the determination does not state this verification.

#### rent-increase-9pct (run 3)

- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Judge failure: ohp: Reasoning applies adult FPL limit (138%) to a household with a child, but OHP requires checking the child against the separate 305% FPL limit; the reasoning does not show this calculation or confirm the child qualifies under 305% FPL.
- Judge failure: oregon-eitc: Program definition states Kids' Credit requires children under 6; child is 10, so only EITC portion applies, but reasoning does not address whether the household meets EITC eligibility criteria (which are not provided in the program definition).
- Judge failure: school-meals: Reasoning does not show income calculation against 185% FPL limit ($40,036 for 2-person household); household income of $26,000 appears eligible but the determination provides no evidentiary calculation.
- Judge failure: advsd: The determination does not verify residency in Multnomah County, which is an explicit must_reside_in requirement for this program.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County (zip 97202 is Portland/Multnomah, but program explicitly requires 'must_reside_in: [multnomah]' and reasoning omits this check).
- Unjudged: 2

### eviction-notice

#### eviction-notice (run 1)

- Judge failure: school-meals: The reasoning states '$32,000 is also above 130% FPL ($35,516)? No, it is below it' but then contradicts itself by citing 185% FPL as the operative limit without explaining why 130% is relevant to this program's actual 185% threshold.
- Unjudged: 1

#### eviction-notice (run 2)

- Judge failure: school-meals: Reasoning compares income to 130% FPL ($35,516), but program specifies 185% FPL income limit ($50,542 for 3-person household); the engine applied wrong threshold.
- Unjudged: 1

#### eviction-notice (run 3)

- Judge failure: ohp: The reasoning cites 138% FPL as the eligibility threshold, but the program definition specifies 200% FPL as income_max_pct_fpl, with separate category limits (Adults: 138%, Children: 305%, Pregnant: 190%); the reasoning does not clarify which category applies or reconcile the program's 200% stated ceiling.

### veteran-renter

#### veteran-renter (run 1)

- Judge failure: ohp: Reasoning states applicant qualifies at 113% FPL, but OHP requires adults to meet 138% FPL minimum; 113% is below the threshold.
- Judge failure: transportation-wallet: Determination does not verify income eligibility against the 200% FPL limit ($31,920 for 1-person household); applicant's $18,000 income is under this limit, but the reasoning omits this required check and only mentions the referral requirement.
- Judge failure: trimet-low-income-fare: Reasoning does not verify residency in Multnomah County, which is an affirmative requirement; zip code 97209 is in Portland/Multnomah, but the determination provides no explicit confirmation of this required fact.

#### veteran-renter (run 2)

- Judge failure: snap: Estimated annual benefit of $1,800 contradicts the program's stated range of $1,200–$9,000 minimum; maximum monthly allotment for household of 1 is $298 (max $3,576/year), making $1,800 implausibly high for a part-time employed single adult with $18,000 annual income.
- Judge failure: ohp: Reasoning cites 138% FPL as the threshold, but OHP's income_max_pct_fpl is 200%, and the other_requirements field lists 138% only as a separate category for 'Adults'—the determination does not clarify which rule applies or reconcile the discrepancy.
- Judge failure: advsd: Reasoning fails to verify residency requirement: zip code 97209 is in Portland/Multnomah County (eligible), but the determination does not explicitly confirm this against the program's must_reside_in requirement.
- Judge failure: lifeline: Reasoning states applicant qualifies 'by income, or by enrollment in SNAP or OHP' but provides no factual basis: intake shows no SNAP/OHP enrollment, and income verification against 135% FPL is not shown (household income $18,000 vs. 1-person FPL limit of $21,546 = 135% × $15,960).

#### veteran-renter (run 3)

- Dollar violation: oregon-eitc: $50 outside [$500–$4000]
- Judge failure: snap: Reasoning states applicant is 'aged 18-64' but intake contains no age field; this assumption about a critical ABAWD eligibility factor is unwarranted.
- Judge failure: ohp: Reasoning uses 138% FPL threshold (a OHP category for adults) but program defines income_max_pct_fpl as 200%, and applies no specific category matching to this single adult; the threshold cited does not match the program definition provided.
- Judge failure: pdx-water-fa: Reasoning attributes requirement ('single-family residential customers') to program that does not appear in the official program definition.
- Judge failure: lifeline: Reasoning asserts household qualifies through SNAP or OHP enrollment, but intake provides no data showing enrollment in these programs.

### senior-renter

#### senior-renter (run 1)

- Judge failure: advsd: Determination does not verify residency in Multnomah County (zip 97211 is Portland/Multnomah, but reasoning omits this required check).
- Judge failure: trimet-low-income-fare: Reasoning states applicant is 65 or older, but household facts do not establish age; has_senior_in_household=true does not confirm applicant's age, and program requires age 18-64 for this reduced-fare program (seniors 65+ use separate program).

#### senior-renter (run 2)

- Judge failure: trimet-low-income-fare: Household has a senior (has_senior_in_household: true) but applicant age is unknown; reasoning states seniors 65+ qualify separately, but household facts do not confirm applicant is 65+ or that the senior is the applicant rather than a different household member.

#### senior-renter (run 3)

- Judge failure: nw-natural-bill-discount: Reasoning cites a '50% tier' that does not exist in the program's benefit schedule; the schedule uses discount percentages (85%, 50%, 30%, 15%) keyed to income ranges, not 'tiers' or percentage-of-SMI bands.
- Judge failure: advsd: Reasoning does not verify that the household resides in Multnomah County (zip 97211 is Portland/Multnomah, but the determination never states this verification).
- Judge failure: trimet-low-income-fare: Reasoning contradicts program definition: applicant is age 65+ (inferred from 'has_senior_in_household: true' with household_size 1), but program's age_max is 64, making seniors ineligible for this reduced-fare program despite the note about separate senior eligibility.

### pregnant-household

#### pregnant-household (run 1)

- Judge failure: pdx-water-fa: Reasoning states 'single-family residential customers' as a program requirement, but the program definition contains no such requirement.
- Judge failure: nw-natural-bill-discount: Reasoning states Oregon tier is '50%' but should state '50% discount' or clarify that 50% is the discount amount, not an income tier percentage; more critically, the reasoning does not verify the applicant is a NW Natural customer, which is an explicit requirement.
- Unjudged: 1

#### pregnant-household (run 2)

- Judge failure: lifeline: The reasoning assumes enrollment in SNAP or OHP without evidence from the intake, contradicting the program's OR rule that requires EITHER income-based OR program-enrollment eligibility to be affirmatively established before determining eligibility.
- Unjudged: 1

#### pregnant-household (run 3)

- Unjudged: 2

### unhoused

#### unhoused (run 1)

- Judge failure: lifeline: Reasoning states household qualifies by income but does not verify that $6,000 annual income is at or below 135% FPL ($21,546 for 1-person); no mention of qualifying program enrollment (SNAP, Medicaid/OHP, SSI, etc.) required by the either/or rule.

#### unhoused (run 2)

- Dollar violation: liheap-energy-trust: $0 outside [$300–$2000]
- Judge failure: liheap-energy-trust: Reasoning asserts a requirement (utility account) that is not in the program definition and contradicts the intake data (unhoused status incompatible with utility account requirement).
- Judge failure: trimet-low-income-fare: Reasoning assumes SNAP or OHP enrollment without evidence in the intake; the intake provides no enrollment status for these programs.

#### unhoused (run 3)

- Judge failure: trimet-low-income-fare: Reasoning claims SNAP or OHP enrollment verifies income, but household intake contains no data about such enrollment; determination cannot rely on unverified facts to override the need to check actual income against the limit.
