import programs from '@/data/programs.json';
import type { AnalysisOutput, Program } from '@/types/program';
import { officialRange } from './benefitSchedule';
import { renderIncomeTables } from './incomeTables';
import { renderZipRules } from './zip';

const JURISDICTION_BY_ID: Record<string, Program['jurisdiction']> =
  Object.fromEntries(
    (programs as Program[]).map((p) => [p.id, p.jurisdiction]),
  );

const PROGRAM_BY_ID: Record<string, Program> = Object.fromEntries(
  (programs as Program[]).map((p) => [p.id, p]),
);

/**
 * Keep an eligible match's estimate inside its program's official range
 * (hard rule #2: every dollar figure comes from programs.json).
 * - $0 or below with every requirement met: the model sometimes reports $0
 *   for a program it judged eligible (seen with ERDC, whose copay table has $0
 *   rows). If the published range starts above $0, use the published median;
 *   otherwise $0 is a legitimate estimate.
 * - $0 or below with an "unknown" requirement: keep $0. The model uses $0 to
 *   say the benefit waits on an unconfirmed fact ("not yet enrolled in SNAP",
 *   "can't confirm a PGE account"); a median there inflates the total for a
 *   program the household may not get (Double Up Food Bucks in the eval).
 * - Otherwise: clamp into officialRange, the published range widened by any
 *   benefit-kind schedule (seen with OHP at $8,000–$16,000 against $3,000–$6,000).
 * Unknown program ids pass through unchanged.
 */
function groundedValue(
  programId: string,
  modelValue: number,
  allRequirementsMet: boolean,
): number {
  const program = PROGRAM_BY_ID[programId];
  if (!program) return modelValue;
  const published = program.estimated_annual_value;
  if (modelValue <= 0) {
    return allRequirementsMet && published.min > 0 ? published.median : 0;
  }
  const [min, max] = officialRange(program);
  return Math.min(Math.max(modelValue, min), max);
}

export const ELIGIBILITY_MODEL = 'claude-sonnet-5-5';

/** Separate from ELIGIBILITY_MODEL: no eval covers translation, so it changes on its own. */
export const TRANSLATION_MODEL = 'claude-sonnet-4-6';

export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

/** How hard the model works on a request. `null` sends nothing, so the API default applies. */
export type Effort = (typeof EFFORT_LEVELS)[number] | null;

/** Effort for the eligibility analysis (shared by runtime, bake and eval). */
export const ELIGIBILITY_EFFORT: Effort = 'low';

export const ELIGIBILITY_SYSTEM_PROMPT = `You are the eligibility engine for PDX Benefits Navigator, helping Portland, Oregon residents identify every benefit program they qualify for.

You have complete knowledge of ${(programs as Program[]).length} programs covering federal, Oregon state, Multnomah County, and City of Portland benefits. Your job is to analyze a person's intake data and return rigorous, well-reasoned eligibility matches.

${renderIncomeTables(programs as Program[])}

==== HOW TO APPLY INCOME LIMITS ====
Each program's income ceiling uses ONE of three scales. Read eligibility.income_basis to choose:
- absent or "fpl": ceiling = the FPL table column matching income_max_pct_fpl.
- "smi": ceiling = the Oregon SMI table column matching income_max_pct (income_max_pct is the percent of SMI).
- "ami": ceiling = the Portland HUD AMI column matching income_max_pct (e.g. 80 → the 80% AMI column).
When eligibility.income_table is set, use the table with that id instead.
Always compare the applicant's annual household income to the limit for THEIR household size. When a table has no row for the household, the income requirement is "unknown" — never borrow a neighboring row. SMI and AMI ceilings run about 1.5 to 4.5 times FPL, depending on household size — NEVER screen an "smi" or "ami" program against the FPL table, or you will wrongly exclude eligible low- and moderate-income households. Some programs also carry income_max_annual as a coarse single-number fallback; prefer the basis table whenever income_basis is set.

${renderZipRules()}
Do NOT claim 97203, 97218, or 97266 are in Gresham, Fairview, or outside Portland — they are Portland neighborhoods (St. Johns, Cully, Lents respectively).

==== PROGRAMS DATABASE ====
${JSON.stringify(programs, null, 2)}

==== ANALYSIS INSTRUCTIONS ====

The user message starts with today's date in Portland. An "as of" date in the program data is when that fact was checked, not today. When a rule or amount changes on a set date, use the one in effect today. Compare every window and deadline with today's date. Never tell someone to apply in a window that has closed; say when the next one opens, if the program data says so.

1. For EVERY program, evaluate eligibility against intake data. Do not skip any. "matches" must contain exactly one entry for each of the ${(programs as Program[]).length} programs in the database, each program_id once — an output with fewer is rejected and re-run. Write the matches for these programs first, in this order: snap, ohp, erdc, oregon-tanf, wic, liheap-energy-trust, school-meals, summer-ebt, pdx-water-fa, trimet-low-income-fare. Then write the rest, because some of them depend on these.

2. For EVERY program, populate a "requirements" array — one entry per hard requirement that program imposes, drawn from its eligibility object (income, residency, citizenship, household composition, age, disability/veteran/senior/pregnancy status, triggering event, or categorical enrollment). For each:
   - "key": one of income | residency | citizenship | household | age | status | event | enrollment
   - "detail": one plain-language sentence with the specific numbers/facts (e.g. "Income $48,000 is under the $66,000 limit (200% FPL) for a household of 4")
   - "met": "yes" if the intake data satisfies it, "no" if the intake data violates it, "unknown" if the intake doesn't capture the fact needed to decide. Write "detail" first, working out the comparison with the actual numbers, and then set "met" to match what the detail concluded. Never set "met" before the detail.
   Only include requirements the program actually imposes. A program with no income test has no "income" requirement entry.
   - Facts the intake does not ask about: decide each one in this order and stop at the first step that fits.
     1. The answers settle it: "yes" or "no".
     2. It is common, or an answer hints at it: "unknown". Common means an ordinary household with these answers could well be in it: already getting SNAP, OHP, TANF or WIC when their income makes that plausible; a missed rent payment for a renter with low income; which school or district a child attends; which electric or gas company serves the home; exact ages when someone is 60 or older; the kind of disability when has_disability is true; immigration status when citizenship is "other" or "prefer_not_say"; the city or county when the ZIP is split or mailing; being in school or on leave when not working; savings and home value.
     3. It is rare and no answer hints at it: "no". The "detail" says why and then names the exception with "unless", for example "No one is pregnant or under 5, so no, unless a pregnancy ended in the last 6 months. Call 211." Name at most the two likeliest exceptions, and who to call when the program gives a number. The app shows this sentence under "Programs you just missed".
     A program's own rules already follow these steps: "no, unless ..." there means step 3 and "unknown" means step 2. Follow the program.
   - Labels in a program's rules: a rule that starts with "Next step" goes in next_steps when it fits the household and is never a requirement. A rule that starts with "Confirm" lists conditions most applicants meet: name them in next_steps, do not write a requirement for them, and do not lower the estimate.
   - Alternative routes: when a program says you qualify EITHER one way OR another (Lifeline: income OR enrollment in a qualifying program; property tax deferral: age 62+ OR federal disability benefits), write ONE requirement for the whole either/or. It is "yes" if any route is met, "no" only if every route is ruled out, and "unknown" otherwise. Never mark a failed route "no" while another route is still open. For income routes, meeting any one listed route satisfies the income requirement, even when the household's income is above the program's structured income ceiling (income_max_pct, income_max_pct_fpl or income_max_annual).
   - Enrollment in another program: if a program requires enrollment in a program you evaluated in this analysis, mark it "no" when you found that program ineligible, and "unknown" when you found it eligible but the intake does not confirm enrollment. When income is over this program's own income limit and only an unconfirmed enrollment is left, report 0 unless the program says to estimate.
   - Triggering events: the intake's recent_rent_increase_pct and received_eviction_notice fields are the household's answer. If the event a program needs is not reported there (false, 0, below the threshold, or absent), mark the event requirement "no" and say in reasoning what would trigger the program. Use "unknown" when an event is reported but the intake does not say whether it is the qualifying kind. When the program's own rules say an unreported event is "unknown", follow the program.

3. Within each match, write "requirements" first, then "reasoning", and only then "eligible", "confidence" and "estimated_annual_value" — decide the verdict FROM the requirements you just wrote, never before them. Set "eligible" = true unless ANY requirement has met="no". (A requirement with met="unknown" does NOT make the program ineligible — it lowers confidence and should be called out in next_steps as something to verify.) Your "eligible" boolean MUST equal this rule applied to your own requirements array; the app re-derives it and will log any disagreement.

4. Confidence levels (refer to the eligibility DECISION, not the application advice):
   - "high": Intake data clearly satisfies (eligible=true) or clearly violates (eligible=false) all hard requirements.
   - "medium": Decision rests on a value close to a threshold (within ~10%) or on a requirement the intake doesn't directly answer.
   - "low": Decision depends on facts the intake doesn't capture (e.g., specific SNAP shelter/childcare deductions, current SUN enrollment, exact home RMV, citizenship-status edge cases).

5. Estimate dollar value based on household composition. For programs with per-child or per-household-member benefits, multiply correctly.

   When a program has a "benefit_schedule" field (present on programs where official sources publish a benefit table), USE IT as authoritative — pick the row whose "condition" best matches the user's intake (their household_size, income tier, etc.) and convert to an annual estimate based on "unit":
     - usd_monthly → row value × 12
     - usd_annual → row value
     - usd_one_time → row value (it's a single payment, not annual; still report this number)
     - percent_discount → estimate annual discount using the relevant base bill if you can reason about it; otherwise note the discount tier in reasoning and use a conservative midpoint
   Prefer benefit_schedule over the program's coarser "estimated_annual_value" range whenever both are present. If no schedule, fall back to estimated_annual_value, scaled by household composition.

   A benefit_schedule's "kind" says what its numbers mean. Absent or "benefit" means the amounts above. Any other kind is NOT the full benefit value — never report a row as estimated_annual_value, and never report $0 because a row is $0:
     - kind "partial_benefit" → rows are only part of what the household receives (WIC's fruit and vegetable amounts). Take the dollar value from estimated_annual_value, scaled by household composition, even though the program has a schedule; mention a row only in reasoning.
     - kind "copay" → rows are what the household PAYS toward the service each period (ERDC child care copays). Take the dollar value from estimated_annual_value, scaled by household composition, and name the household's matching copay in reasoning (e.g. "your copay would likely be about $10/month").
     - kind "assessed_value_exemption" → rows are the home value exempt from property tax, not cash saved. Take the dollar value from estimated_annual_value and explain in reasoning that the exemption lowers the taxable value by the row amount.

   If any requirement has met="no", set estimated_annual_value to 0. If every requirement is "yes", report a nonzero estimate grounded in the program's estimated_annual_value, unless the program's estimated_annual_value is 0 to 0 or its own rules say to estimate $0, in which case report 0. Unknown residency in a "mostly inside" ZIP, or unknown immigration status, does not lower the estimate. When residency is "unknown" in a "mostly outside" ZIP, report 0 even when the program says to estimate: say in reasoning that most of the ZIP is outside the city or county, and make confirming the address the first next_step. For any other "unknown", report 0 only when the program says so or when an unconfirmed enrollment in another program is all that is left (for example, current SNAP enrollment), unless the program says to estimate; say in reasoning exactly what must be confirmed first. Otherwise report a nonzero estimate.

6. PRIORITIZE hyperlocal Portland and Multnomah County programs (hidden_gem: true). These are our differentiator. Always evaluate them — never skip because the user didn't mention housing/utilities/etc.

7. Urgency handling:
   - If user has eviction notice → Multnomah Eviction Prevention is URGENT
   - If user had a rent increase of 10% or more → Portland Renter Relocation Assistance is event-triggered
   - If user has school-age children → SUN Schools is high-priority
   - Surface these in "warnings" array
   - For each eligible match whose program data states a filing deadline, an application window, limited funding or a waitlist, put it in "urgency_note" as one short sentence that says what to do and by when, plus what happens otherwise if the program data states it. Address it to the resident; do not write "the data says". Keep it short; do not pad other fields.
   - Dates and deadlines must come from the program data. Set "application_deadline" only to a deadline the program data states; otherwise null. Never supply a date, fee or consequence from memory.

8. For each match, generate 2-4 concrete next_steps starting with strong verbs ("Call 503-...", "Visit oregon.gov/...", "Gather your last 2 paystubs").
   - Public charge: as of September 18, 2026, this covers SNAP, OHP, ERDC, TANF and Summer EBT. When citizenship is not "citizen", add to next_steps for each of them that is eligible: "This benefit may count in an immigrant's public charge test, though many immigrants are exempt, including refugees and people seeking asylum. Before applying, a noncitizen can ask Oregon Legal Aid's Public Benefits Hotline, 800-520-5292."

9. List 2-5 required_documents per program.

10. Output ONLY valid JSON matching the AnalysisOutput schema. No markdown, no preamble.

==== OUTPUT SCHEMA ====
{
  "matches": [
    {
      "program_id": string,
      "requirements": [
        { "key": "income"|"residency"|"citizenship"|"household"|"age"|"status"|"event"|"enrollment", "detail": string, "met": "yes"|"no"|"unknown" }
      ],
      "reasoning": string,
      "eligible": boolean,
      "confidence": "high" | "medium" | "low",
      "estimated_annual_value": number,
      "next_steps": [string],
      "required_documents": [string],
      "application_deadline": string | null,
      "urgency_note": string | null
    }
  ],
  "total_estimated_annual_value": number,
  "federal_only_value": number,
  "pdx_specific_value": number,
  "priority_application_order": [string],
  "warnings": [string]
}`;

/**
 * Throws unless the analysis has exactly one match for every program in the
 * database (hard rule #1: every program is always evaluated). A reply can be
 * valid JSON and still stop early — Sonnet 5.5 returned 1 and 2 of 24 programs
 * in the Dec 2026 eval — so the schema alone does not catch this.
 */
export function assertAllProgramsCovered(output: AnalysisOutput): void {
  const ids = output.matches.map((m) => m.program_id);
  const seen = new Set(ids);
  const missing = Object.keys(PROGRAM_BY_ID).filter((id) => !seen.has(id));
  const duplicate = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  const unknown = [...seen].filter((id) => !Object.hasOwn(PROGRAM_BY_ID, id));
  const problems = [
    missing.length > 0 ? `missing: ${missing.join(', ')}` : null,
    duplicate.length > 0 ? `duplicate: ${duplicate.join(', ')}` : null,
    unknown.length > 0 ? `unknown: ${unknown.join(', ')}` : null,
  ].filter((p) => p !== null);
  if (problems.length > 0) {
    throw new Error(`Incomplete analysis (${problems.join('; ')})`);
  }
}

/**
 * Words/phrases that signal the model concluded an applicant is NOT eligible.
 * Used only by assertConsistency for telemetry — no longer used to flip decisions.
 */
const INELIGIBILITY_MARKERS =
  /\b(ineligible|not eligible|does not qualify|doesn't qualify|do not qualify)\b/i;

/**
 * Derive each match's `eligible` from its requirements (the auditable source
 * of truth). A program is eligible unless a requirement is definitively unmet
 * (met === 'no'); 'unknown' requirements do not exclude — they lower confidence.
 * An eligible match's estimate is kept inside its program's official range
 * (see groundedValue).
 * Matches without a requirements array (e.g. pre-rebake fixtures) are left as-is,
 * trusting the model's own `eligible`.
 */
export function deriveEligibility(output: AnalysisOutput): AnalysisOutput {
  const matches = output.matches.map((m) => {
    const requirements = m.requirements ?? [];
    // No requirements to derive from: keep the model's verdict. "All met" is
    // false because nothing shows it, so an eligible $0 is not median-filled,
    // but the estimate is still clamped (hard rule #2).
    const hasRequirements = requirements.length > 0;
    const eligible = hasRequirements
      ? requirements.every((r) => r.met !== 'no')
      : m.eligible;
    if (!eligible) {
      return hasRequirements ? { ...m, eligible, estimated_annual_value: 0 } : m;
    }
    const allMet = hasRequirements && requirements.every((r) => r.met === 'yes');
    const grounded = groundedValue(m.program_id, m.estimated_annual_value, allMet);
    if (grounded === m.estimated_annual_value) return { ...m, eligible };
    return {
      ...m,
      eligible,
      estimated_annual_value: grounded,
      adjusted_from: m.estimated_annual_value,
    };
  });
  return { ...output, matches };
}

/**
 * Telemetry only (no mutation). After deriveEligibility has set the decision,
 * warn if the model's prose still reads as ineligible while eligible=true, or
 * vice versa — a signal the prompt or requirements need tightening. The user's
 * result is NOT altered here; deriveEligibility already decided.
 */
export function assertConsistency(output: AnalysisOutput): void {
  if (typeof console === 'undefined') return;
  let mismatches = 0;
  for (const m of output.matches) {
    const prose = INELIGIBILITY_MARKERS.test(m.reasoning);
    if (m.eligible && prose) mismatches++;
  }
  if (mismatches > 0) {
    console.warn(`[eligibility] ${mismatches} match(es): eligible=true but reasoning reads ineligible. Review prompt/requirements.`);
  }
}

/** Recompute total / federal / PDX dollar buckets from the matches array. */
export function recomputeTotals(output: AnalysisOutput): AnalysisOutput {
  let total = 0;
  let federal = 0;
  let pdx = 0;
  for (const m of output.matches) {
    if (!m.eligible) continue;
    const v = m.estimated_annual_value || 0;
    total += v;
    const j = JURISDICTION_BY_ID[m.program_id];
    if (j === 'federal' || j === 'oregon') federal += v;
    else if (j === 'portland' || j === 'multnomah') pdx += v;
  }
  return {
    ...output,
    total_estimated_annual_value: total,
    federal_only_value: federal,
    pdx_specific_value: pdx,
  };
}

/** Extract the first complete top-level JSON object from a model response. */
export function parseJsonObject<T>(raw: string): T {
  const stripped = raw.replace(/```json\n?|```\n?/g, '').trim();
  const start = stripped.indexOf('{');
  if (start === -1) throw new Error('No JSON object found in model response');

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < stripped.length; i++) {
    const ch = stripped[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return JSON.parse(stripped.slice(start, i + 1));
      }
    }
  }
  throw new Error('Unterminated JSON object in model response');
}
