# PDX Benefits Navigator

Screens one household against every federal, Oregon, Multnomah County, and City of Portland benefit program and estimates what each is worth per year.

## Programs

**Program**:
A benefit offered by one jurisdiction (federal, Oregon, Multnomah County, or City of Portland), with published eligibility rules.
_Avoid_: Benefit (ambiguous with its dollar value), service

**Hidden gem**:
A locally funded program that national screening tools do not check.

**Benefit schedule**:
A program's published table of exact amounts by household condition, such as SNAP allotments by household size. Its kind says what the amounts mean: a benefit the household receives (the default), one part of that benefit (WIC's fruit and vegetable amount), a copay the household pays (ERDC), or an assessed-value exemption (veterans property tax). Only a benefit-kind schedule is a dollar value; the other kinds are context for the reasoning.
_Avoid_: Official table, benefit table

**Official range**:
The published minimum and maximum annual dollar value of a program, widened to include its benefit schedule when the schedule is benefit-kind and in dollars. Data validation requires every such schedule to overlap the published range. One definition, used by both the screener and the eval.
_Avoid_: Estimated annual value (that name is used for both this and the Estimate), accepted range

## Screening one household

**Match**:
The screening result for one program against one household: the decision, the requirements behind it, and the estimate.
_Avoid_: Result, card

**Requirement**:
One rule a program imposes, marked met, unmet, or unknown for this household.

**Eligible**:
A match with no unmet requirement. Unknown requirements lower confidence but never make a match ineligible.
_Avoid_: Qualifies (fine in UI copy, not as the term)

**Near miss**:
An ineligible match, shown with the requirement that failed.

**Estimate**:
The annual dollar value of one eligible match for this household. Always above zero; a $0 figure means the match has no estimate.
_Avoid_: Value, amount

**Unestimated match**:
An eligible match with no estimate. Shown as "Ask the program", counted beside the headline total, and never inside it.
_Avoid_: $0 match, not estimated

**Headline total**:
The sum of the estimates of all eligible matches, with the count of unestimated matches shown beside it.

**Likely range**:
The low and high bounds for the headline total, summed from the official ranges of exactly the matches the headline total counts. Hidden from the results page until the bounds fit the household's size.
_Avoid_: Confidence band

## Keeping coverage (the work rules)

**Work rule**:
The federal rule that some adults on the Oregon Health Plan or SNAP must show 80 hours a month of work, school, service or a work program, or show they are exempt. Each program has its own.
_Avoid_: Work requirement in UI copy (fine in citations), ABAWD

**Outcome**:
The coverage check's result for one program and one person: the rule does not appear to apply, appears exempt, appears to be meeting it, appears short, or cannot tell.
_Avoid_: Match (that is the screener's term), verdict

**Ground**:
A reason a person may be outside the work rule. A direct ground matches the rule's own words and gives an exempt outcome. A may-apply ground depends on someone else's judgment and never changes the outcome on its own.
_Avoid_: Exemption reason, excuse

**Not final**:
A rule or fact that Oregon or the federal agency has not settled. Shown on the page as "Not settled yet", with what is known and its date.
