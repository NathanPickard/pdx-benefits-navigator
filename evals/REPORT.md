# Eval Report

- Date: 2026-11-29T19:37:18.343Z
- Eligibility model: claude-sonnet-4-6
- Judge model: claude-haiku-4-5-20251001
- Git SHA: 04d0bb4
- Runs per case: 1
- Cases: 14

## Scoreboard

| case | F1 | precision | recall | $ in-range | conf. agree | reasoning pass | flags |
| --- | --- | --- | --- | --- | --- | --- | --- |
| maria | 0.95 | 0.91 | 1.00 | 88% | 100% | 94% |  |
| james | 1.00 | 1.00 | 1.00 | 100% | 100% | 93% |  |
| rose | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| cliff-snap-under | 0.96 | 0.92 | 1.00 | 100% | 100% | 82% |  |
| cliff-snap-over | 0.95 | 0.91 | 1.00 | 100% | — | 87% |  |
| cliff-ohp-under | 1.00 | 1.00 | 1.00 | 100% | — | 82% |  |
| cliff-ohp-over | 0.83 | 0.83 | 0.83 | 100% | — | 80% |  |
| zip-gresham | 0.96 | 0.92 | 1.00 | 87% | — | 53% |  |
| rent-increase-9pct | 0.96 | 0.93 | 1.00 | 100% | — | 72% |  |
| eviction-notice | 1.00 | 1.00 | 1.00 | 100% | — | 94% |  |
| veteran-renter | 0.96 | 0.92 | 1.00 | 100% | — | 87% |  |
| senior-renter | 1.00 | 1.00 | 1.00 | 100% | — | 69% |  |
| pregnant-household | 0.82 | 0.70 | 1.00 | 100% | — | 86% |  |
| unhoused | 0.92 | 0.86 | 1.00 | 100% | — | 77% |  |
| Aggregate | 0.95 | 0.92 | 0.99 | 98% | 100% | 80% |  |

## Failures

### maria

- False positive: oregon-eitc
- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Dollar violation: erdc: $0 outside [$8000–$18000]
- Judge failure: oregon-eitc: Program's income_max_annual is $30,000; household income of $48,000 exceeds this limit, contradicting eligibility determination.

### james

- Judge failure: trimet-low-income-fare: Reasoning assumes age 18–64 without basis; intake provides no age field, and disability alone does not confirm age eligibility.

### rose

- Judge failure: snap: Reasoning states income exceeds 130% FPL threshold ($21,600 > $20,748) but concludes eligible without explaining how the gross income test is waived; the exemption for seniors applies only to the net income test, not to bypass the gross income limit entirely.
- Judge failure: cep-weatherization: Reasoning assumes applicant is 55+ based solely on 'has_senior_in_household: true', but intake data does not confirm applicant's age; the program requires the applicant themselves to be 55+ and/or have a disability, not merely have a senior in the household.
- Judge failure: lifeline: Determination assumes OHP/Medicaid eligibility without evidence in intake data; income of $21,600 exceeds the 135% FPL threshold of $21,546 by $54, failing the primary income test; no qualifying program enrollment is documented in the household facts.
- Judge failure: double-up-food-bucks: Determination contradicts itself: marks eligible=true while reasoning 'ineligible pending SNAP enrollment confirmation'; also claims income is 'slightly above gross income threshold' without citing any FPL table value provided to the engine.

### cliff-snap-under

- False positive: pdx-renter-relocation
- Judge failure: ohp: The reasoning conflates adult and child FPL thresholds; it should evaluate the household against the applicable limits (138% FPL for adults, 305% FPL for children) separately, not use the adult threshold to justify overall eligibility.
- Judge failure: pdx-renter-relocation: Determination marked eligible=true but reasoning explains why the triggering event is absent, making the household ineligible; this is internally contradictory.
- Judge failure: double-up-food-bucks: Reasoning asserts applicant 'appears likely' to be SNAP-approved, but program explicitly requires SNAP enrollment as sole eligibility gate; intake contains no SNAP/EBT enrollment status field, so this cannot be verified from household facts.

### cliff-snap-over

- False positive: double-up-food-bucks
- Judge failure: erdc: Monthly income calculation is incorrect: $36,000/year ÷ 12 = $3,000/month, but the reasoning states this falls in the '$2,277–$3,414/month bracket' when it actually falls in the '$3,415–$3,984.99' bracket (copay $10), not '$5–$10/month range'.
- Judge failure: double-up-food-bucks: Determination marks eligible=true but reasoning states 'marking ineligible pending SNAP determination'—a direct contradiction.

### cliff-ohp-under

- Judge failure: oregon-eitc: The reasoning estimates Oregon EIC value at $800, but conflates federal EITC with Oregon EIC and misrepresents Oregon EIC as a percentage add-on (9-12%) to federal EITC; Oregon EIC is a separate state credit with its own calculation, not simply 9% of federal EITC.
- Judge failure: cep-weatherization: The determination marks eligible=true for a renter, but the program definition explicitly requires 'owning and occupying the home' for the flagship free weatherization program.

### cliff-ohp-over

- False positive: multco-eviction-prev
- False negative: oregon-eitc
- Judge failure: multco-eviction-prev: Program definition states triggered_by_event: 'eviction_notice' is required for eligibility, but reasoning marks eligible=true while explicitly stating 'No triggering event currently exists' and the applicant has not received an eviction notice.
- Judge failure: cep-weatherization: The determination marks the applicant eligible despite acknowledging they fail the program's stated requirement (own and occupy home; be 55+ and/or have disability), and does not definitively establish that 'renter-focused' services exist within this program's scope.

### zip-gresham

- False positive: oregon-eitc
- Dollar violation: ohp: $8000 outside [$3000–$6000]
- Dollar violation: wic: $0 outside [$312–$1500]
- Judge failure: ohp: Estimated annual value of $6,000 contradicts the program's stated range (min $3,000, max $6,000); reasoning inflates it to ~$8,000 by multiplying median by household composition, which exceeds the program's maximum.
- Judge failure: oregon-eitc: Applicant's $40,000 income exceeds the program's stated income_max_annual of $30,000, contradicting the eligibility determination of true.
- Judge failure: pge-iqbd: Determination contradicts itself: states 'Marking eligible=false only because PGE customer status is unknown' then sets eligible=true, and assigns estimated_annual_value of 0 which contradicts the program's stated range of $300–$1,500 minimum.
- Judge failure: sun-service-system: ZIP 97030 (Gresham) is not listed in the Portland city limits table and the program requires residence in Multnomah County; while Gresham is within Multnomah County geographically, the program definition states 'must_reside_in: [multnomah]' but does not clarify whether this means the city of Multnomah (County) broadly or specific Portland/SUN service areas, and the determination asserts eligibility based on county residence alone without confirming the child attends or lives near an actual SUN school as required.
- Judge failure: advsd: ZIP 97030 is not in Multnomah County; the program requires residence in Multnomah County, making this household ineligible.
- Judge failure: lifeline: Monthly benefit of $9.25 × 12 = $111/year is incorrect; this should be $111/month or ~$1,332/year. The reasoning conflates the median estimated annual value ($111) with the actual monthly benefit amount ($9.25).
- Judge failure: trimet-low-income-fare: ZIP 97030 (Gresham) is not in Multnomah County; it is in Clackamas County, and the program requires residence in Multnomah County only.

### rent-increase-9pct

- False positive: oregon-tanf
- Judge failure: ohp: The reasoning applies an adult threshold (138% FPL) to a 2-person household containing 1 adult and 1 child, but should evaluate each household member under their respective category (the adult at 138% FPL and the child at 305% FPL).
- Judge failure: oregon-eitc: Reasoning contradicts the program definition: Oregon Kids Credit requires children under 6, but applicant's child is age 10 and ineligible; reasoning acknowledges this but still bases eligibility determination on it.
- Judge failure: lifeline: The reasoning contradicts the program definition: Lifeline eligibility requires EITHER income ≤135% FPL OR enrollment in a qualifying program, but the determination assumes income alone suffices and does not establish that the household is enrolled in SNAP, Medicaid, SSI, or another qualifying program.
- Judge failure: double-up-food-bucks: Reasoning states household is 'eligible for SNAP (confirmed above)' but no SNAP eligibility determination or confirmation appears in the intake data or prior analysis.
- Judge failure: oregon-tanf: Household size is 2 but TANF payment standard should be compared to household of 3 (2 adults + 1 child), not household of 2.

### eviction-notice

- Judge failure: ohp: The reasoning applies a single 138% FPL threshold to the household, but OHP requires evaluating adults and children separately against their distinct thresholds; the determination does not clearly establish that both the adult(s) and child meet their respective eligibility criteria as separate lines of analysis.

### veteran-renter

- False positive: multco-eviction-prev
- Judge failure: multco-eviction-prev: Determination marks applicant as eligible (true) while simultaneously reasoning they are ineligible due to lack of triggering event; these contradict each other.
- Judge failure: cep-weatherization: Determination marks applicant eligible despite program requirement that flagship weatherization 'requires owning and occupying the home' — applicant is a renter, not a homeowner.

### senior-renter

- Judge failure: cep-weatherization: Determination contradicts program requirement: program requires OWN AND OCCUPY the home; household is a renter, not an owner.
- Judge failure: lifeline: Determination assumes applicant will enroll in SNAP, but household facts show no current SNAP enrollment and do not establish eligibility for SNAP; reasoning conflates a future contingency with present qualification.
- Judge failure: trimet-low-income-fare: Program eligibility requires age 18–64; reasoning acknowledges applicant may be 65+ (senior) but still marks as eligible under the 18–64 age-restricted program rather than noting ineligibility or deferring to the separate senior pathway.
- Judge failure: double-up-food-bucks: Determination marked eligible: true while reasoning states applicant is not yet SNAP-enrolled and therefore ineligible now; these contradict each other.

### pregnant-household

- False positive: snap
- False positive: oregon-eitc
- False positive: double-up-food-bucks
- Judge failure: oregon-eitc: Applicant's $35,000 annual income exceeds the program's stated income_max_annual of $30,000.
- Judge failure: trimet-low-income-fare: The reasoning assumes the applicant qualifies for OHP or SNAP without any evidence in the intake that they are enrolled in or qualify for these programs.

### unhoused

- False positive: multco-eviction-prev
- Judge failure: multco-eviction-prev: Program definition requires 'must_be_renter: true' and 'triggered_by_event: eviction_notice'; applicant is unhoused with no eviction notice, so does not meet the stated triggering criteria.
- Judge failure: inclusionary-housing: Program requires applicants to be renters (must_be_renter: true); household is unhoused and not currently a renter, making assumption about prospective renter status insufficient without explicit program language permitting it.
- Judge failure: double-up-food-bucks: Determination assumes applicant will be eligible for SNAP but provides no evidence from intake that SNAP eligibility has been established or that applicant currently holds an Oregon Trail Card, which is the sole eligibility gate for this program.
