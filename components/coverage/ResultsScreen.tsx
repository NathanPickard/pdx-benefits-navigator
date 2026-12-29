'use client';

import { useId, useMemo, type CSSProperties, type Ref } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  Pencil,
  Phone,
  RotateCcw,
  Scale,
  TriangleAlert,
  XCircle,
} from 'lucide-react';

import {
  COVERAGE_STRINGS_EN,
  fill,
  type CoverageAnswers,
  type CoverageResult,
  type OutcomeKind,
  type RequirementState,
  type RuleId,
} from '@/lib/coverage';

import { COVERAGE_COPY } from './copy';
import type { PersonForm } from './documentInputs';
import { Papers } from './Papers';
import {
  anyNotFinal,
  expanderKeys,
  resultView,
  sectionTitle,
  type OhpDates,
  type ProgramView,
  type SharedView,
} from './resultLayout';
import { Expander, NotFinalPill, RuleDetails, RuleMarks, SOURCE_LINK_STYLE } from './RuleDetails';

const copy = COVERAGE_COPY.result;
const strings = COVERAGE_STRINGS_EN;

const AMBER_TEXT = 'oklch(0.46 0.12 65)';

interface Tone {
  band: string;
  pill: string;
  Icon: typeof CheckCircle2;
}

const GOOD: Tone = { band: 'var(--moss)', pill: 'pill-moss', Icon: CheckCircle2 };

const TONES: Record<OutcomeKind, Tone> = {
  not_applicable: GOOD,
  exempt: GOOD,
  meeting: GOOD,
  short: { band: 'var(--sun)', pill: 'pill-sun-solid', Icon: TriangleAlert },
  cannot_tell: { band: 'var(--sky)', pill: 'pill-sky', Icon: HelpCircle },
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

/**
 * The result, shortest part first: where the person stands and the one thing
 * to do next for each program, then the lines both programs share, then
 * everything else behind labelled expanders. `resultView` decides the order.
 */
export function ResultsScreen({
  result,
  answers,
  person,
  onPersonChange,
  headingRef,
  onBack,
  onStartOver,
}: ResultsScreenProps) {
  const view = useMemo(() => resultView(result), [result]);
  const shared = view.shared;
  const hasShared = shared !== null && (shared.nextStep !== null || shared.tell.length > 0 || shared.keep.length > 0);

  return (
    <div className="flex flex-col" style={{ gap: 12 }}>
      <header>
        <div className="eyebrow" style={{ marginBottom: 2 }}>
          {copy.eyebrow}
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display"
          style={{
            fontSize: 'clamp(1.25rem, 5.2vw, 2.2rem)',
            lineHeight: 1.15,
            margin: 0,
            fontWeight: 500,
            letterSpacing: '-0.02em',
            scrollMarginTop: 96,
          }}
        >
          {copy.title}
        </h1>
        <p className="flex items-start" style={{ gap: 6, margin: '6px 0 0', fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink)' }}>
          <Scale size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3, color: 'var(--ink-2)' }} />
          <span>{COVERAGE_COPY.standingLine}</span>
        </p>
      </header>

      {view.programs.map((program) => (
        <SummaryCard key={program.outcome.program} view={program} />
      ))}

      {hasShared && <SharedCard shared={shared} />}

      <p style={{ margin: '2px 4px 0', color: 'var(--ink-2)', fontSize: '0.88rem', lineHeight: 1.55 }}>
        {result.disclaimer} {strings.agencyHelp}
      </p>

      {view.draft && (
        <div className="rc-card-flat flex items-start" style={{ padding: '14px 18px', gap: 12 }}>
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: 'var(--ink-2)' }} />
          <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '0.92rem', lineHeight: 1.55 }}>
            <strong style={{ color: 'var(--ink)' }}>{copy.draft.title}</strong> {copy.draft.body}
          </p>
        </div>
      )}

      {view.programs.map((program) => (
        <DetailsCard key={program.outcome.program} view={program} />
      ))}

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

/* ─────────────────────── Shown at once ─────────────────────── */

const CARD_PAD: CSSProperties = { padding: '12px 16px 14px' };
const SUMMARY_PILL: CSSProperties = { fontSize: '0.78rem', padding: '0.2rem 0.6rem' };

/** Where the person stands for one program, and the one thing to do next. */
function SummaryCard({ view }: { view: ProgramView }) {
  const headingId = useId();
  const { outcome } = view;
  const tone = TONES[outcome.kind];
  const activity = outcome.kind === 'short' ? outcome.activity : undefined;

  return (
    <article className="rc-card" aria-labelledby={headingId} style={{ overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ height: 5, background: tone.band }} />
      <div style={CARD_PAD}>
        <div className="flex flex-wrap items-center" style={{ gap: 6 }}>
          <span className="pill pill-clay" style={SUMMARY_PILL}>
            {strings.programs[outcome.program]}
          </span>
          <span className={`pill ${tone.pill}`} style={{ ...SUMMARY_PILL, fontWeight: 600 }}>
            <tone.Icon size={13} aria-hidden="true" />
            {copy.kind[outcome.kind]}
          </span>
        </div>
        <h2
          id={headingId}
          className="font-display"
          style={{
            fontSize: 'clamp(1.15rem, 3.8vw, 1.6rem)',
            lineHeight: 1.2,
            margin: '8px 0 0',
            fontWeight: 500,
            letterSpacing: '-0.015em',
          }}
        >
          {outcome.headline}
        </h2>

        {view.dates && <DatesNote dates={view.dates} />}

        {activity && activity.hoursShort > 0 && (
          <HoursMeter counted={activity.countedHours} required={activity.requiredHours} short={activity.hoursShort} />
        )}

        {outcome.kind === 'cannot_tell' && outcome.deciders.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              {copy.sections.deciders}
            </div>
            <Bullets items={outcome.deciders.map(({ text, ruleIds }) => ({ key: text, text, ruleIds }))} />
            <RuleDetails ruleIds={outcome.deciders.flatMap((decider) => decider.ruleIds)} />
          </div>
        )}

        {view.nextStep && <NextStep text={view.nextStep} />}

        <p className="flex flex-wrap items-center" style={{ gap: '2px 6px', margin: '8px 0 0', fontSize: '0.86rem', color: 'var(--ink-2)' }}>
          <Phone size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{view.call.label}</span>
          <a href={`tel:${view.call.phone}`} className="tabular" style={{ ...SOURCE_LINK_STYLE, fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
            {view.call.phone}
          </a>
        </p>
      </div>
    </article>
  );
}

function NextStep({ text }: { text: string }) {
  return (
    <div style={{ marginTop: 10 }}>
      <div className="eyebrow" style={{ marginBottom: 1 }}>
        {copy.sections.next}
      </div>
      <p style={{ ...ITEM_TEXT_STYLE, fontWeight: 600, lineHeight: 1.4 }}>{text}</p>
    </div>
  );
}

/** Oregon's confirmed OHP dates, with the page they were read on. */
function DatesNote({ dates }: { dates: OhpDates }) {
  return (
    <div
      style={{
        marginTop: 10,
        padding: '8px 12px',
        borderRadius: 12,
        background: 'var(--moss-soft)',
        border: '1px solid oklch(0.85 0.05 150)',
      }}
    >
      <p className="flex items-start" style={{ ...ITEM_TEXT_STYLE, gap: 8, fontSize: '0.92rem', lineHeight: 1.4 }}>
        <CalendarCheck size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: 'var(--moss-2)' }} />
        <span>{dates.text}</span>
      </p>
      <a
        href={dates.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...SOURCE_LINK_STYLE, display: 'inline-block', fontSize: '0.76rem', marginTop: 2 }}
      >
        <ExternalLink size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 4, verticalAlign: '-1px' }} />
        {dates.sourceLabel}
        <span className="sr-only">{COVERAGE_COPY.rule.newTab}</span>
      </a>
    </div>
  );
}

/** The lines both programs give, said once. */
function SharedCard({ shared }: { shared: SharedView }) {
  const headingId = useId();
  return (
    <section className="rc-card-soft" aria-labelledby={headingId} style={{ padding: '12px 18px 4px' }}>
      <h2 id={headingId} className="eyebrow" style={{ margin: 0 }}>
        {copy.both}
      </h2>
      {shared.nextStep && <NextStep text={shared.nextStep} />}
      {shared.tell.length > 0 && (
        <div style={{ margin: '8px 0 10px' }}>
          <Bullets items={shared.tell.map((text) => ({ key: text, text }))} />
        </div>
      )}
      {shared.keep.length > 0 && (
        <Expander label={copy.sections.keep}>
          <Bullets items={shared.keep.map((text) => ({ key: text, text }))} />
        </Expander>
      )}
    </section>
  );
}

/* ─────────────────────── Behind expanders ─────────────────────── */

/** Everything else about one program. Each part is closed until the person opens it. */
function DetailsCard({ view }: { view: ProgramView }) {
  const headingId = useId();
  const { outcome } = view;
  const program = outcome.program;
  const keys = expanderKeys(view);
  const has = (key: (typeof keys)[number]) => keys.includes(key);
  const options = outcome.kind === 'short' ? outcome.options : [];
  const reasonRules = outcome.reasons.flatMap((reason) => reason.ruleIds);
  const optionRules = options.flatMap((option) => option.ruleIds);
  const groundRules = outcome.possibleGrounds.flatMap((ground) => ground.ruleIds);
  const timingRules = outcome.timing.flatMap((note) => note.ruleIds);

  return (
    <section className="rc-card" aria-labelledby={headingId} style={{ padding: '14px 18px 4px' }}>
      <h2 id={headingId} className="font-display" style={{ margin: '0 0 10px', fontSize: '1.2rem', lineHeight: 1.2, fontWeight: 500 }}>
        {fill(copy.detailsTitle, { program: COVERAGE_COPY.programShort[program] })}
      </h2>

      <Expander label={sectionTitle('why', program)} marks={<UncheckedMark ruleIds={reasonRules} />}>
        <ul style={LIST_STYLE}>
          {outcome.reasons.map((reason) => {
            const state = STATES[reason.state];
            return (
              <li key={reason.key} className="flex items-start" style={{ gap: 10 }}>
                <state.Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3, color: state.color }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: state.color }}>{copy.state[reason.state]}</div>
                  <p style={ITEM_TEXT_STYLE}>{reason.text}</p>
                  <RuleDetails ruleIds={reason.ruleIds} />
                </div>
              </li>
            );
          })}
        </ul>
      </Expander>

      {has('options') && (
        <Expander label={sectionTitle('options', program)} marks={<UncheckedMark ruleIds={optionRules} />}>
          <Bullets items={options} />
          <RuleDetails ruleIds={optionRules} />
        </Expander>
      )}

      {has('possible') && (
        <Expander label={sectionTitle('possible', program)} marks={<UncheckedMark ruleIds={groundRules} />}>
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
          <RuleDetails ruleIds={groundRules} />
        </Expander>
      )}

      {has('tell') && (
        <Expander label={sectionTitle('tell', program)}>
          <Bullets items={view.tellMore.map((text) => ({ key: text, text }))} />
        </Expander>
      )}

      {has('keep') && (
        <Expander label={sectionTitle('keep', program)}>
          <Bullets items={view.keep.map((text) => ({ key: text, text }))} />
        </Expander>
      )}

      {has('timing') && (
        <Expander label={sectionTitle('timing', program)} marks={<UncheckedMark ruleIds={timingRules} />}>
          <Bullets items={outcome.timing} />
          <RuleDetails ruleIds={timingRules} />
        </Expander>
      )}

      {has('caveats') && (
        <Expander label={sectionTitle('caveats', program)}>
          <ul style={LIST_STYLE}>
            {outcome.caveats.map((caveat) => (
              <li key={caveat.ruleId}>
                <p style={{ ...ITEM_TEXT_STYLE, color: 'var(--ink-2)', fontSize: '0.94rem' }}>{caveat.text}</p>
                <RuleDetails ruleIds={[caveat.ruleId]} />
              </li>
            ))}
          </ul>
        </Expander>
      )}
    </section>
  );
}

/**
 * On a closed part, only unchecked wording is flagged. Rules that are not
 * settled have a row of their own ("Not settled yet") in the same list, so
 * that warning is also on screen before anything is opened.
 */
function UncheckedMark({ ruleIds }: { ruleIds: readonly RuleId[] }) {
  return <RuleMarks ruleIds={ruleIds} only="unverified" />;
}

function HoursMeter({ counted, required, short }: { counted: number; required: number; short: number }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div className="flex flex-wrap items-center justify-between" style={{ gap: '4px 10px' }}>
        <span className="font-display" style={{ fontSize: '1.15rem', lineHeight: 1.15, fontWeight: 500 }}>
          {fill(copy.hours, { counted: count(counted), required: count(required) })}
        </span>
        <span className="pill pill-sun-solid" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
          {fill(copy.hoursShort, { short: count(short) })}
        </span>
      </div>
      <div
        aria-hidden="true"
        style={{
          height: 8,
          marginTop: 8,
          borderRadius: 999,
          background: 'var(--paper-2)',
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
