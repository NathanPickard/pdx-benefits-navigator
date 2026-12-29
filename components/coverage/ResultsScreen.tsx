'use client';

import { useId, type CSSProperties, type ReactNode, type Ref } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ChevronRight, HelpCircle, Info, Pencil, RotateCcw, Scale, TriangleAlert, XCircle } from 'lucide-react';

import {
  COVERAGE_STRINGS_EN,
  citedRuleIds,
  fill,
  type CoverageAnswers,
  type CoverageResult,
  type OutcomeKind,
  type ProgramOutcome,
  type RequirementState,
  type RuleId,
} from '@/lib/coverage';

import { COVERAGE_COPY } from './copy';
import type { PersonForm } from './documentInputs';
import { Papers } from './Papers';
import { NotFinalPill, RuleDetails, anyNotFinal, anyUnverified } from './RuleDetails';

const copy = COVERAGE_COPY.result;
const strings = COVERAGE_STRINGS_EN;

const AMBER_TEXT = 'oklch(0.46 0.12 65)';

interface Tone {
  band: string;
  tile: string;
  icon: string;
  pill: string;
  Icon: typeof CheckCircle2;
}

const GOOD: Tone = {
  band: 'var(--moss)',
  tile: 'var(--moss-soft)',
  icon: 'var(--moss-2)',
  pill: 'pill-moss',
  Icon: CheckCircle2,
};

const TONES: Record<OutcomeKind, Tone> = {
  not_applicable: GOOD,
  exempt: GOOD,
  meeting: GOOD,
  short: { band: 'var(--sun)', tile: 'var(--sun-soft)', icon: AMBER_TEXT, pill: 'pill-sun-solid', Icon: TriangleAlert },
  cannot_tell: {
    band: 'var(--sky)',
    tile: 'var(--sky-soft)',
    icon: 'oklch(0.45 0.10 232)',
    pill: 'pill-sky',
    Icon: HelpCircle,
  },
};

const STATES: Record<RequirementState, { color: string; Icon: typeof CheckCircle2 }> = {
  met: { color: 'var(--moss-2)', Icon: CheckCircle2 },
  unmet: { color: AMBER_TEXT, Icon: XCircle },
  unknown: { color: 'var(--ink-2)', Icon: HelpCircle },
};

const LIST_STYLE: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
};

const ITEM_TEXT_STYLE: CSSProperties = { margin: 0, color: 'var(--ink)', fontSize: '0.98rem', lineHeight: 1.55 };

function count(value: number): string {
  return value.toLocaleString(strings.locale, { maximumFractionDigits: 2 });
}

interface ResultsScreenProps {
  result: CoverageResult;
  /** The answers on the current path, used to fill in the papers. */
  answers: CoverageAnswers;
  person: PersonForm;
  onPersonChange: (person: PersonForm) => void;
  headingRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onStartOver: () => void;
}

export function ResultsScreen({
  result,
  answers,
  person,
  onPersonChange,
  headingRef,
  onBack,
  onStartOver,
}: ResultsScreenProps) {
  const cited = result.programs.flatMap(citedRuleIds);

  return (
    <div className="flex flex-col" style={{ gap: 24 }}>
      <header>
        <div className="eyebrow mb-2">{copy.eyebrow}</div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display"
          style={{
            fontSize: 'clamp(1.8rem, 5vw, 2.4rem)',
            lineHeight: 1.1,
            margin: 0,
            fontWeight: 500,
            letterSpacing: '-0.02em',
            scrollMarginTop: 96,
          }}
        >
          {copy.title}
        </h1>
      </header>

      <div
        className="rc-card-soft flex items-start"
        style={{ padding: '16px 18px', gap: 12 }}
      >
        <Scale size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: 'var(--ink-2)' }} />
        <div>
          <p style={{ margin: 0, fontWeight: 700, fontSize: '1.02rem', color: 'var(--ink)' }}>
            {COVERAGE_COPY.standingLine}
          </p>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-2)', fontSize: '0.92rem', lineHeight: 1.55 }}>
            {result.disclaimer} {strings.agencyHelp}
          </p>
        </div>
      </div>

      {result.programs.map((outcome) => (
        <OutcomeCard key={outcome.program} outcome={outcome} />
      ))}

      {anyUnverified(cited) && (
        <div className="rc-card-flat flex items-start" style={{ padding: '14px 18px', gap: 12 }}>
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: 'var(--ink-2)' }} />
          <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '0.92rem', lineHeight: 1.55 }}>
            <strong style={{ color: 'var(--ink)' }}>{copy.draft.title}</strong> {copy.draft.body}
          </p>
        </div>
      )}

      <Papers result={result} answers={answers} person={person} onPersonChange={onPersonChange} />

      <div className="rc-card-flat" style={{ padding: '18px 20px' }}>
        <p style={{ margin: 0, color: 'var(--ink)', fontSize: '0.95rem', lineHeight: 1.55, fontWeight: 600 }}>
          {copy.notSaved}
        </p>
        <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 14 }}>
          <button type="button" className="rc-btn rc-btn-outline" onClick={onBack}>
            <Pencil size={14} aria-hidden="true" /> {copy.change}
          </button>
          <button type="button" className="rc-btn rc-btn-ghost" onClick={onStartOver}>
            <RotateCcw size={14} aria-hidden="true" /> {copy.startOver}
          </button>
        </div>
        <p style={{ margin: '16px 0 0', color: 'var(--ink-2)', fontSize: '0.92rem' }}>
          {copy.more}{' '}
          <Link
            href="/intake"
            className="inline-flex items-center"
            style={{ gap: 4, fontWeight: 600, color: 'oklch(0.40 0.10 150)', textDecoration: 'underline' }}
          >
            {copy.moreLink} <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────── One program ─────────────────────── */

function OutcomeCard({ outcome }: { outcome: ProgramOutcome }) {
  const headingId = useId();
  const tone = TONES[outcome.kind];
  const agency = strings.agency[outcome.program];
  const activity = outcome.kind === 'short' ? outcome.activity : undefined;

  return (
    <article className="rc-card" aria-labelledby={headingId} style={{ overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ height: 6, background: tone.band }} />
      <div className="rc-card-pad-lg">
        <div className="flex items-center" style={{ gap: 12 }}>
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              width: 44,
              height: 44,
              borderRadius: 14,
              background: tone.tile,
              color: tone.icon,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <tone.Icon size={24} />
          </span>
          <div className="flex flex-wrap items-center" style={{ gap: 6, minWidth: 0 }}>
            <span className="pill pill-clay">{strings.programs[outcome.program]}</span>
            <span className={`pill ${tone.pill}`} style={{ fontWeight: 600 }}>
              {copy.kind[outcome.kind]}
            </span>
          </div>
        </div>
        <h2
          id={headingId}
          className="font-display"
          style={{
            fontSize: 'clamp(1.45rem, 4.4vw, 1.85rem)',
            lineHeight: 1.18,
            margin: '14px 0 0',
            fontWeight: 500,
            letterSpacing: '-0.015em',
          }}
        >
          {outcome.headline}
        </h2>

        {activity && activity.hoursShort > 0 && (
          <HoursMeter counted={activity.countedHours} required={activity.requiredHours} short={activity.hoursShort} />
        )}

        <Section title={copy.sections.why}>
          <ul style={LIST_STYLE}>
            {outcome.reasons.map((reason) => {
              const state = STATES[reason.state];
              return (
                <li key={reason.key} className="flex items-start" style={{ gap: 10 }}>
                  <state.Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3, color: state.color }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: state.color }}>
                      {copy.state[reason.state]}
                    </div>
                    <p style={ITEM_TEXT_STYLE}>{reason.text}</p>
                    <RuleDetails ruleIds={reason.ruleIds} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>

        {outcome.kind === 'cannot_tell' && outcome.deciders.length > 0 && (
          <Section title={copy.sections.deciders} ruleIds={outcome.deciders.flatMap((decider) => decider.ruleIds)}>
            <Bullets items={outcome.deciders.map(({ text, ruleIds }) => ({ key: text, text, ruleIds }))} />
          </Section>
        )}

        {outcome.kind === 'short' && outcome.options.length > 0 && (
          <Section title={copy.sections.options} ruleIds={outcome.options.flatMap((option) => option.ruleIds)}>
            <Bullets items={outcome.options} />
          </Section>
        )}

        {outcome.possibleGrounds.length > 0 && (
          <Section
            title={copy.sections.possible}
            ruleIds={outcome.possibleGrounds.flatMap((ground) => ground.ruleIds)}
          >
            <ul style={LIST_STYLE}>
              {outcome.possibleGrounds.map((ground) => (
                <li key={ground.key} className="rc-card-soft" style={{ padding: '14px 16px' }}>
                  <div className="flex flex-wrap items-center" style={{ gap: 6, marginBottom: 6 }}>
                    <span className="pill pill-sky" style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem' }}>
                      {copy.certainty[ground.certainty]}
                    </span>
                    {anyNotFinal(ground.ruleIds) && <NotFinalPill />}
                  </div>
                  <p style={ITEM_TEXT_STYLE}>{ground.text}</p>
                  <p style={{ ...ITEM_TEXT_STYLE, marginTop: 6, color: 'var(--ink-2)', fontSize: '0.92rem' }}>
                    <strong>{copy.askLabel}</strong> {ground.claim}
                  </p>
                  <p style={{ ...ITEM_TEXT_STYLE, marginTop: 4, color: 'var(--ink-2)', fontSize: '0.92rem' }}>
                    <strong>{copy.proofLabel}</strong> {ground.proof}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title={fill(copy.sections.tell, { agency })}>
          <Bullets items={outcome.tell.map((text) => ({ key: text, text }))} />
        </Section>

        <Section title={copy.sections.keep}>
          <Bullets items={outcome.keep.map((text) => ({ key: text, text }))} />
        </Section>

        {outcome.timing.length > 0 && (
          <details
            className="rc-disclosure"
            open={outcome.kind === 'short' || outcome.kind === 'cannot_tell'}
            style={{ marginTop: 22, borderTop: '1px solid var(--rule)', paddingTop: 10 }}
          >
            <summary>
              <ChevronRight size={14} className="rc-disclosure-chevron" aria-hidden="true" />
              <h3 className="eyebrow" style={{ margin: 0 }}>
                {copy.sections.timing}
              </h3>
              {anyNotFinal(outcome.timing.flatMap((note) => note.ruleIds)) && <NotFinalPill />}
            </summary>
            <div style={{ paddingBottom: 4 }}>
              <Bullets items={outcome.timing} />
              <RuleDetails ruleIds={outcome.timing.flatMap((note) => note.ruleIds)} />
            </div>
          </details>
        )}

        {outcome.caveats.length > 0 && (
          <Section title={copy.sections.caveats}>
            <ul style={LIST_STYLE}>
              {outcome.caveats.map((caveat) => (
                <li key={caveat.ruleId} className="flex flex-wrap items-start" style={{ gap: 8 }}>
                  <NotFinalPill />
                  <p style={{ ...ITEM_TEXT_STYLE, flex: '1 1 240px', color: 'var(--ink-2)', fontSize: '0.94rem' }}>
                    {caveat.text}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </article>
  );
}

function HoursMeter({ counted, required, short }: { counted: number; required: number; short: number }) {
  return (
    <div className="rc-card-soft" style={{ padding: '16px 18px', marginTop: 20 }}>
      <div className="flex flex-wrap items-center justify-between" style={{ gap: 10 }}>
        <span className="font-display" style={{ fontSize: '1.45rem', lineHeight: 1.1, fontWeight: 500 }}>
          {fill(copy.hours, { counted: count(counted), required: count(required) })}
        </span>
        <span className="pill pill-sun-solid" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
          {fill(copy.hoursShort, { short: count(short) })}
        </span>
      </div>
      <div
        aria-hidden="true"
        style={{
          height: 10,
          marginTop: 12,
          borderRadius: 999,
          background: 'var(--card-rose)',
          border: '1px solid var(--rule-3)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.min(100, (counted / required) * 100)}%`,
            height: '100%',
            background: 'var(--sun-2)',
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
}

function Section({ title, ruleIds, children }: { title: string; ruleIds?: RuleId[]; children: ReactNode }) {
  return (
    <section style={{ marginTop: 22, borderTop: '1px solid var(--rule)', paddingTop: 18 }}>
      <h3 className="eyebrow" style={{ margin: '0 0 10px' }}>
        {title}
      </h3>
      {children}
      {ruleIds && <RuleDetails ruleIds={ruleIds} />}
    </section>
  );
}

function Bullets({ items }: { items: readonly { key: string; text: string; ruleIds?: RuleId[] }[] }) {
  return (
    <ul style={LIST_STYLE}>
      {items.map((item) => (
        <li key={item.key} className="flex items-start" style={{ gap: 10 }}>
          <span
            aria-hidden="true"
            style={{ flexShrink: 0, width: 6, height: 6, marginTop: 10, borderRadius: 999, background: 'var(--ink-3)' }}
          />
          <div style={{ minWidth: 0 }}>
            <p style={ITEM_TEXT_STYLE}>{item.text}</p>
            {item.ruleIds && anyNotFinal(item.ruleIds) && (
              <div style={{ marginTop: 4 }}>
                <NotFinalPill />
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
