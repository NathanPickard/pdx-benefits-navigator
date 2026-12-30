import type { OregonCounty } from './facts';
import type { ProgramId, RuleId } from './rules';
import type { CoverageStrings } from './strings';

export type HealthFact =
  | 'ssi_ssdi'
  | 'other_disability_pay'
  | 'health_condition'
  | 'in_treatment'
  | 'cares_for_disabled';

export type SituationFact =
  | 'veteran_total'
  | 'veteran_partial'
  | 'foster_care_at_18'
  | 'tanf_jobs'
  | 'unemployment_benefits'
  | 'recent_release';

export type OtherActivity = 'work_program' | 'volunteer';

export type OtherFact = 'seasonal' | 'hospital_stay' | 'medical_travel' | 'disaster';

/**
 * What a person tells us about themselves. Every field is optional: a missing
 * field means "not answered yet". For the pick-all-that-fit questions an empty
 * list means "none of these".
 */
export interface CoverageAnswers {
  benefits?: 'ohp' | 'snap' | 'both';
  /** Age in whole years. */
  age?: number;
  county?: OregonCounty | 'not_sure';
  pregnancy?: 'pregnant' | 'recent' | 'no';
  medicare?: 'yes' | 'no' | 'not_sure';
  tribal?: 'member' | 'ihs_eligible' | 'no';
  caresForChild?: boolean;
  /** Whole years; only read when `caresForChild` is true. */
  youngestChildAge?: number;
  health?: HealthFact[];
  situations?: SituationFact[];
  school?: 'half_time_or_more' | 'less_than_half_time' | 'none';
  /** Paid work in a usual month. */
  workHours?: number;
  /** Pay from work in a usual month, before taxes, in dollars. */
  monthlyEarnings?: number;
  /**
   * All income of the household in a usual month, before taxes, in dollars.
   * Read for OHP only: its income route counts the household (42 CFR 435.552(f)(2)).
   */
  householdMonthlyIncome?: number;
  otherActivities?: OtherActivity[];
  workProgramHours?: number;
  volunteerHours?: number;
  otherFacts?: OtherFact[];
  /** Total pay from work over the last 6 months; only read for seasonal work. */
  earningsLast6Months?: number;
}

export type QuestionId = keyof CoverageAnswers;

/** A requirement's state for this person, as defined in CONTEXT.md. */
export type RequirementState = 'met' | 'unmet' | 'unknown';

export type GroundKey =
  | keyof CoverageStrings['grounds']['ohp']
  | keyof CoverageStrings['grounds']['snap'];

export type ReasonKey = keyof CoverageStrings['reasons'] | GroundKey;

export interface Reason {
  key: ReasonKey;
  state: RequirementState;
  text: string;
  ruleIds: RuleId[];
}

/**
 * `direct`: the answer matches the rule's own words.
 * `may_apply`: someone else (the agency, a doctor) decides it, or it turns on
 * a fact the questions do not capture. In the second case the outcome also
 * carries a decider for that fact.
 * `short_term`: it covers a month or a few months only.
 * Only `direct` grounds produce an exempt outcome.
 */
export type GroundCertainty = 'direct' | 'may_apply' | 'short_term';

export interface Ground {
  key: GroundKey;
  certainty: GroundCertainty;
  /** `met` for direct grounds, `unknown` otherwise. */
  state: RequirementState;
  text: string;
  /** What to tell or ask the agency. */
  claim: string;
  /** The proof that decides it, and that the person should keep. */
  proof: string;
  ruleIds: RuleId[];
}

/** A sentence with the rules it rests on. */
export interface Note {
  key: string;
  text: string;
  ruleIds: RuleId[];
}

export type ActivityRoute = 'hours' | 'income' | 'school' | 'thirty_hours';

export interface ActivityPicture {
  requiredHours: number;
  /** Hours a month that count for sure. */
  countedHours: number;
  /** Hours a month if the agency also counts the ones we could not confirm. */
  possibleHours: number;
  /** `requiredHours` minus `countedHours`, never below zero. */
  hoursShort: number;
  hours: { work: number; workProgram: number; volunteer: number };
  income: {
    monthlyEarnings: number | null;
    /** OHP only: the household income reported, or null if not reported. */
    householdMonthlyIncome?: number | null;
    /** The monthly pay that meets the rule. For SNAP this is the weekly figure averaged over a month. */
    monthlyThreshold: number;
    /** SNAP only. */
    weeklyThreshold: number | null;
    met: boolean;
    shortBy: number | null;
  };
  /** The ways the person appears to meet the rule. Empty when short or unknown. */
  metBy: ActivityRoute[];
}

/** The fact that would settle a `cannot_tell` outcome. */
export interface Decider {
  key: keyof CoverageStrings['deciders'];
  text: string;
  /** Set when the missing fact is an unanswered question. */
  questionId?: QuestionId;
  ruleIds: RuleId[];
}

/** A caveat from a rule that is not final. */
export interface Caveat {
  ruleId: RuleId;
  text: string;
}

interface OutcomeBase {
  program: ProgramId;
  headline: string;
  reasons: Reason[];
  /** Grounds that may apply or last a short time. Claim them, but do not rely on them alone. */
  possibleGrounds: Ground[];
  /** What to send or tell the agency. */
  tell: string[];
  /** What proof to keep. */
  keep: string[];
  timing: Note[];
  caveats: Caveat[];
}

/** The rule does not appear to apply to this person at all. */
export interface NotApplicableOutcome extends OutcomeBase {
  kind: 'not_applicable';
  /**
   * ISO date. Set when the rule is known not to apply only through that day,
   * as for a county on Oregon's dated SNAP exempt list.
   */
  through?: string;
}

/** Appears exempt. `grounds` are direct grounds, easiest to prove first. */
export interface ExemptOutcome extends OutcomeBase {
  kind: 'exempt';
  grounds: Ground[];
  activity?: ActivityPicture;
  /**
   * `'snap'` when the only ground is that the SNAP work rule applies to the
   * person (42 CFR 435.554(c)(7)). The exemption ends when SNAP stops or the
   * SNAP rule stops applying; `activity` and `options` then show where the
   * person would stand under the OHP rule on its own.
   */
  lastsWhile?: 'snap';
  /** Ways to meet the rule itself. Present only with `lastsWhile`. */
  options?: Note[];
}

/** Appears to be meeting the rule through hours, income or school. */
export interface MeetingOutcome extends OutcomeBase {
  kind: 'meeting';
  activity: ActivityPicture;
}

/** Appears subject to the rule and short. */
export interface ShortOutcome extends OutcomeBase {
  kind: 'short';
  activity: ActivityPicture;
  /** Other ways to meet the rule. */
  options: Note[];
}

export interface CannotTellOutcome extends OutcomeBase {
  kind: 'cannot_tell';
  deciders: Decider[];
  activity?: ActivityPicture;
  /** The ways to meet the rule while the open question is settled. Set with `activity`. */
  options?: Note[];
}

export type ProgramOutcome =
  | NotApplicableOutcome
  | ExemptOutcome
  | MeetingOutcome
  | ShortOutcome
  | CannotTellOutcome;

export type OutcomeKind = ProgramOutcome['kind'];

export interface CoverageResult {
  /** The day the result is for, as an ISO date. Anything dated that is shown with it reads this. */
  today: string;
  /** One outcome per program the person is on, OHP first. Empty until `benefits` is answered. */
  programs: ProgramOutcome[];
  /** Every not-final caveat across the outcomes, without repeats. */
  caveats: Caveat[];
  disclaimer: string;
}
