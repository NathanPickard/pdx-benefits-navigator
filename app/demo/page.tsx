import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, Heart, ShieldCheck } from 'lucide-react';

import { AppBar } from '@/components/brand/AppBar';
import { formatUsd } from '@/lib/estimate';
import { DEMO_FIXTURES } from '@/lib/demoFixtures';
import { PROGRAM_BY_ID, PROGRAM_COUNT, compareGemThenValue } from '@/lib/programs';
import { SITE_NAME } from '@/lib/site';

type Fixture = {
  total_estimated_annual_value: number;
  matches: { program_id: string; eligible: boolean; estimated_annual_value: number }[];
};

const TOP_PROGRAM_COUNT = 4;
const ICON_SIZE = 18;

/**
 * Top programs for a persona, derived from the fixture: eligible hidden-gem
 * programs first (the differentiator), then the highest-value other eligible
 * programs, capped at n. Always real and always eligible.
 */
const topPrograms = (f: Fixture, n = TOP_PROGRAM_COUNT): string[] => {
  return f.matches
    .filter((m) => m.eligible)
    .map((m) => {
      const program = PROGRAM_BY_ID.get(m.program_id);
      return {
        match: m,
        program: { hidden_gem: program?.hidden_gem ?? false },
        label: program?.short_name ?? m.program_id,
      };
    })
    .sort(compareGemThenValue)
    .slice(0, n)
    .map((row) => row.label);
};

const estimateFromFixture = (f: Fixture) =>
  `~${formatUsd(f.total_estimated_annual_value)}/year`;

interface ScenarioCard {
  slug: string;
  name: string;
  /** First name, for the card's link: "See María's results". */
  short: string;
  tagline: string;
  facts: { label: string; value: string }[];
  topPrograms: string[];
  estimate: string;
  icon: ReactNode;
}

const SCENARIOS: ScenarioCard[] = [
  {
    slug: 'maria',
    name: 'María & family',
    short: 'María',
    tagline: 'Working family, recent 12% rent increase',
    facts: [
      { label: 'Household', value: '4 people · 2 kids (5 & 8)' },
      { label: 'Income', value: '$48,000 / year, part-time' },
      { label: 'Where', value: 'Cully (97218) · renting' },
      { label: 'Language', value: 'Spanish · green card holder' },
    ],
    topPrograms: topPrograms(DEMO_FIXTURES.maria),
    estimate: estimateFromFixture(DEMO_FIXTURES.maria),
    icon: <Heart size={ICON_SIZE} />,
  },
  {
    slug: 'james',
    name: 'James',
    short: 'James',
    tagline: 'Veteran with a disability, lost his job',
    facts: [
      { label: 'Household', value: '1 person, no kids' },
      { label: 'Income', value: '$0 / year, unemployed' },
      { label: 'Where', value: 'St. Johns (97203) · homeowner' },
      { label: 'Status', value: 'Veteran · service-connected disability' },
    ],
    topPrograms: topPrograms(DEMO_FIXTURES.james),
    estimate: estimateFromFixture(DEMO_FIXTURES.james),
    icon: <ShieldCheck size={ICON_SIZE} />,
  },
  {
    slug: 'rose',
    name: 'Rose',
    short: 'Rose',
    tagline: 'Senior on Social Security, owns her home',
    facts: [
      { label: 'Household', value: '1 person, age 73' },
      { label: 'Income', value: '$21,600 / year (SS only)' },
      { label: 'Where', value: 'Lents (97266) · homeowner' },
      { label: 'Language', value: 'Vietnamese' },
    ],
    topPrograms: topPrograms(DEMO_FIXTURES.rose),
    estimate: estimateFromFixture(DEMO_FIXTURES.rose),
    icon: <Briefcase size={ICON_SIZE} />,
  },
];

export const metadata = {
  title: `Demo scenarios — ${SITE_NAME}`,
};

export default function DemoHubPage() {
  return (
    <>
      <AppBar />
      <main className="rc-container rc-page-pad">
        <header style={{ marginBottom: 32 }}>
          <div className="eyebrow mb-3" style={{ color: 'var(--moss-2)' }}>
            Demo scenarios
          </div>
          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(2rem, 5vw, 2.6rem)',
              lineHeight: 1.1,
              margin: '0 0 12px',
              fontWeight: 500,
              letterSpacing: '-0.02em',
            }}
          >
            Three example Portland households.
          </h1>
          <p style={{ maxWidth: 640, margin: 0, color: 'var(--ink-2)', lineHeight: 1.55 }}>
            Each scenario was checked against all {PROGRAM_COUNT} federal, Oregon, Multnomah
            County, and Portland programs. Pick one to see what that household qualifies for
            and how to apply. No API key needed.
          </p>
        </header>

        <div className="rc-cols-3">
          {SCENARIOS.map((s) => (
            <ScenarioCardView key={s.slug} scenario={s} />
          ))}
        </div>

        <p style={{ marginTop: 32, color: 'var(--ink-2)', fontSize: '0.94rem' }}>
          Or{' '}
          <Link
            href="/intake"
            style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'underline' }}
          >
            answer the questions yourself
          </Link>{' '}
          for a personalized analysis.
        </p>
      </main>
    </>
  );
}

function ScenarioCardView({ scenario: s }: { scenario: ScenarioCard }) {
  return (
    <article className="rc-card flex flex-col" style={{ padding: 24, gap: 16 }}>
      <div className="flex items-center" style={{ gap: 10 }}>
        <span
          aria-hidden="true"
          style={{
            width: 36,
            height: 36,
            borderRadius: 999,
            background: 'var(--paper-2)',
            color: 'var(--ink-2)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {s.icon}
        </span>
        <h2
          className="font-display"
          style={{ fontSize: '1.3rem', margin: 0, fontWeight: 500, letterSpacing: '-0.015em' }}
        >
          {s.name}
        </h2>
      </div>
      <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '0.94rem', lineHeight: 1.5 }}>
        {s.tagline}
      </p>
      <dl className="flex flex-col" style={{ margin: 0, gap: 8, fontSize: '0.86rem' }}>
        {s.facts.map((f) => (
          <div key={f.label} className="flex justify-between" style={{ gap: 12 }}>
            <dt className="tag">{f.label}</dt>
            <dd style={{ margin: 0, textAlign: 'right', fontWeight: 500 }}>{f.value}</dd>
          </div>
        ))}
      </dl>
      <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 14 }}>
        <div className="eyebrow mb-2" style={{ color: 'var(--moss-2)' }}>
          Top programs
        </div>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', lineHeight: 1.6 }}>
          {s.topPrograms.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
      <div
        className="flex items-baseline justify-between"
        style={{ marginTop: 'auto', borderTop: '1px solid var(--rule)', paddingTop: 14, gap: 12 }}
      >
        <span className="tag">Estimated total</span>
        <span className="font-display tabular" style={{ fontSize: '1.2rem', fontWeight: 500 }}>
          {s.estimate}
        </span>
      </div>
      <Link
        href={`/demo/${s.slug}`}
        className="rc-btn rc-btn-rose"
        style={{ width: '100%', justifyContent: 'center' }}
      >
        See {s.short}&rsquo;s results <ArrowRight size={14} />
      </Link>
    </article>
  );
}
