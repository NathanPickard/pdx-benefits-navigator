import mariaFixture from "@/data/scenarios/maria.json";
import jamesFixture from "@/data/scenarios/james.json";
import roseFixture from "@/data/scenarios/rose.json";
import { PROGRAM_BY_ID } from "@/lib/programs";

const eligibleCount = (f: { matches: { eligible: boolean }[] }) =>
  f.matches.filter((m) => m.eligible).length;

export const MARIA_TOTAL = mariaFixture.total_estimated_annual_value;
export const MARIA_FEDERAL = mariaFixture.federal_only_value;
export const MARIA_ELIGIBLE = eligibleCount(mariaFixture);

/** María's eligible matches that are hidden gems: the ones only a Portland tool finds. */
export const MARIA_GEMS = mariaFixture.matches.filter(
  (m) => m.eligible && PROGRAM_BY_ID.get(m.program_id)?.hidden_gem
).length;

const LOCAL_LAYER_ROUNDING = 100;

/** Round to the nearest LOCAL_LAYER_ROUNDING dollars for prose ("about $8,600"). */
function roundForProse(n: number): number {
  return Math.round(n / LOCAL_LAYER_ROUNDING) * LOCAL_LAYER_ROUNDING;
}

const LOCAL_LAYER_VALUES = [mariaFixture, jamesFixture, roseFixture].map(
  (f) => f.pdx_specific_value
);

/**
 * What the Portland and Multnomah County programs add for the three example
 * households, lowest and highest. Site copy quotes this range, so it follows
 * the demo data when the fixtures are re-baked.
 */
export const LOCAL_LAYER_MIN = roundForProse(Math.min(...LOCAL_LAYER_VALUES));
export const LOCAL_LAYER_MAX = roundForProse(Math.max(...LOCAL_LAYER_VALUES));

export interface ScenarioSummary {
  slug: string;
  name: string;
  short: string;
  zip: string;
  blurb: string;
  total: number;
  eligibleCount: number;
  accent: "rose" | "moss" | "sun";
}

export const SCENARIO_SUMMARIES: readonly ScenarioSummary[] = [
  {
    slug: "maria",
    name: "María & family",
    short: "María",
    zip: "97218 · Cully",
    blurb:
      "Family of 4 · 2 kids · part-time at Fred Meyer · rent went up 12%.",
    total: MARIA_TOTAL,
    eligibleCount: MARIA_ELIGIBLE,
    accent: "rose",
  },
  {
    slug: "james",
    name: "James",
    short: "James",
    zip: "97203 · St. Johns",
    blurb: "Single · disabled vet · unemployed · owns home in St. Johns.",
    total: jamesFixture.total_estimated_annual_value,
    eligibleCount: eligibleCount(jamesFixture),
    accent: "moss",
  },
  {
    slug: "rose",
    name: "Rose",
    short: "Rose",
    zip: "97266 · Lents",
    blurb: "Senior · widow · Social Security only · owns home in Lents.",
    total: roseFixture.total_estimated_annual_value,
    eligibleCount: eligibleCount(roseFixture),
    accent: "sun",
  },
];
