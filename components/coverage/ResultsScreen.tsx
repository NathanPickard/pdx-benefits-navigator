'use client';

import { useId, useMemo, type CSSProperties, type ReactNode, type Ref } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  CircleMinus,
  CornerDownRight,
  ExternalLink,
  Flag,
  HelpCircle,
  Hourglass,
  Info,
  Pencil,
  Phone,
  RotateCcw,
  Scale,
  TriangleAlert,
  XCircle,
} from 'lucide-react';

import {
  fill,
  type CoverageAnswers,
  type CoverageResult,
  type Decider,
  type RuleId,
} from '@/lib/coverage';

import { useCoverageBundle } from './BundleContext';
import type { PersonForm } from './documentInputs';
import { Papers } from './Papers';
import {
  anyNotFinal,
  expanderKeys,
  hoursLines,
  reasonRows,
  resultView,
  sectionTitle,
  waysToMeet,
  type Condition,
  type HoursPicture,
  type OhpDates,
  type ProgramView,
  type ReasonMark,
  type SharedView,
  type Tone as ToneName,
} from './resultLayout';
import { Expander, NotFinalPill, RuleDetails, RuleMarks, SOURCE_LINK_STYLE } from './RuleDetails';

const AMBER_TEXT = 'oklch(0.46 0.12 65)';

const SKY_RULE = 'oklch(0.84 0.04 232)';
const SUN_RULE = 'oklch(0.86 0.07 75)';

interface Tone {
  band: string;
  pill: string;
  Icon: typeof CheckCircle2;
  /** Fill and edge of the box that says what the result rests on. */
  box: { background: string; border: string };
}

const SKY_BOX = { background: 'var(--sky-soft)', border: `1px solid ${SKY_RULE}` };
const SUN_BOX = { background: 'var(--sun-soft)', border: `1px solid ${SUN_RULE}` };
const MOSS_BOX = { background: 'var(--moss-soft)', border: '1px solid oklch(0.85 0.05 150)' };

/**
 * A result that can end is never green: the OHP result that rests on SNAP is
 * amber like a short one, and a result with an end date is blue like an open one.
 */
const TONES: Record<ToneName, Tone> = {
  good: { band: 'var(--moss)', pill: 'pill-moss', Icon: CheckCircle2, box: SKY_BOX },
  conditional: { band: 'var(--sun)', pill: 'pill-sun', Icon: Hourglass, box: SUN_BOX },
  dated: { band: 'var(--sky)', pill: 'pill-sky', Icon: CalendarClock, box: SKY_BOX },
  short: { band: 'var(--sun)', pill: 'pill-sun-solid', Icon: TriangleAlert, box: SUN_BOX },
  open: { band: 'var(--sky)', pill: 'pill-sky', Icon: HelpCircle, box: SKY_BOX },
};

const MARKS: Record<ReasonMark, { color: string; Icon: typeof CheckCircle2 }> = {
  met: { color: 'var(--moss-2)', Icon: CheckCircle2 },
  unmet: { color: AMBER_TEXT, Icon: XCircle },
  unknown: { color: 'var(--ink-2)', Icon: HelpCircle },
  spare: { color: 'var(--ink-2)', Icon: CircleMinus },
  turning_point: { color: 'var(--ink-2)', Icon: CornerDownRight },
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
 * everything else behind labelled expanders. `resultView` decides the order,
 * and which card comes first.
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
  const bundle = useCoverageBundle();
  const copy = bundle.copy.result;
  const view = useMemo(() => resultView(result, { bundle }), [result, bundle]);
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
          <span>{bundle.copy.standingLine}</span>
        </p>
      </header>

      {view.programs.map((program) => (
        <SummaryCard key={program.outcome.program} view={program} />
      ))}

      {hasShared && <SharedCard shared={shared} />}

      <p style={{ margin: '2px 4px 0', color: 'var(--ink-2)', fontSize: '0.88rem', lineHeight: 1.55 }}>
        {result.disclaimer} {bundle.strings.agencyHelp}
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

/**
 * Where the person stands for one program, and the one thing to do next.
 *
 * Three shapes. A result we cannot tell puts the fact that would settle it,
 * and who to ask, straight under the headline. A result that can end (exempt
 * only through SNAP, or outside the rule only through a date) puts what it
 * rests on there, with where the person stands once it ends. Every other
 * result keeps the plain order: dates, hours, next step.
 */
function SummaryCard({ view }: { view: ProgramView }) {
  const { strings } = useCoverageBundle();
  const headingId = useId();
  const { outcome } = view;
  const tone = TONES[view.tone];
  const deciders = outcome.kind === 'cannot_tell' ? outcome.deciders : [];
  const hours = view.hours && <HoursMeter hours={view.hours} />;
  const dates = view.dates && <DatesNote dates={view.dates} />;
  const next = view.nextStep && <NextStep text={view.nextStep} />;
  const call = <CallLine call={view.call} style={{ margin: '8px 0 0' }} />;

  return (
    <article className="rc-card" aria-labelledby={headingId} style={{ overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ height: 5, background: tone.band }} />
      {view.startHere && (
        <p
          className="flex items-center"
          style={{
            gap: 8,
            margin: 0,
            padding: '7px 16px',
            background: 'var(--sun-soft)',
            borderBottom: `1px solid ${SUN_RULE}`,
            color: 'var(--ink)',
            fontSize: '0.9rem',
            fontWeight: 700,
            lineHeight: 1.35,
          }}
        >
          <Flag size={15} aria-hidden="true" style={{ flexShrink: 0, color: AMBER_TEXT }} />
          <span>{view.startHere}</span>
        </p>
      )}
      <div style={CARD_PAD}>
        <div className="flex flex-wrap items-center" style={{ gap: 6 }}>
          <span className="pill pill-clay" style={SUMMARY_PILL}>
            {strings.programs[outcome.program]}
          </span>
          <span className={`pill ${tone.pill}`} style={{ ...SUMMARY_PILL, fontWeight: 600 }}>
            <tone.Icon size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
            {view.kindLabel}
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

        {deciders.length > 0 ? (
          <>
            <DecidersBox deciders={deciders} ask={view.ask} askLead={view.askLead} call={view.call} box={tone.box} />
            {next}
            {hours}
            {dates}
            {!view.ask && call}
          </>
        ) : view.condition ? (
          <>
            <ConditionBox condition={view.condition} box={tone.box}>
              {hours}
            </ConditionBox>
            {next}
            {dates}
            {call}
          </>
        ) : (
          <>
            {dates}
            {hours}
            {next}
            {call}
          </>
        )}
      </div>
    </article>
  );
}

const BOX_STYLE: CSSProperties = { marginTop: 10, padding: '10px 12px 12px', borderRadius: 12 };
const BOX_LEAD_STYLE: CSSProperties = { ...ITEM_TEXT_STYLE, fontWeight: 600, lineHeight: 1.45 };

/** The number to call for a program, as a line of its own or inside a box. */
function CallLine({ call, lead, style }: { call: ProgramView['call']; lead?: string; style?: CSSProperties }) {
  return (
    <p className="flex flex-wrap items-center" style={{ gap: '2px 6px', margin: 0, fontSize: '0.86rem', color: 'var(--ink-2)', ...style }}>
      <Phone size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
      {lead && <strong style={{ color: 'var(--ink)' }}>{lead}</strong>}
      <span>{call.label}</span>
      <a href={`tel:${call.phone}`} className="tabular" style={{ ...SOURCE_LINK_STYLE, fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
        {call.phone}
      </a>
    </p>
  );
}

interface DecidersBoxProps {
  deciders: readonly Decider[];
  /** "Ask ODHS.", or null when the open fact is the person's own to give. */
  ask: string | null;
  /** The same words, or null when the open fact already ends with them. */
  askLead: string | null;
  call: ProgramView['call'];
  box: Tone['box'];
}

/** The fact that would settle the result, with who to ask and their number. Never behind an expander. */
function DecidersBox({ deciders, ask, askLead, call, box }: DecidersBoxProps) {
  const copy = useCoverageBundle().copy.result;
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} style={{ ...BOX_STYLE, ...box }}>
      <h3 id={headingId} className="eyebrow" style={{ margin: '0 0 4px', color: 'var(--ink)' }}>
        {copy.sections.deciders}
      </h3>
      <ul style={{ ...LIST_STYLE, gap: 8 }}>
        {deciders.map((decider) => (
          <li key={decider.key}>
            <p style={BOX_LEAD_STYLE}>{decider.text}</p>
          </li>
        ))}
      </ul>
      {ask && <CallLine call={call} lead={askLead ?? undefined} style={{ marginTop: 8, color: 'var(--ink)' }} />}
      <RuleDetails ruleIds={deciders.flatMap((decider) => decider.ruleIds)} />
    </section>
  );
}

/** What a result that can end rests on, and where the person stands once it ends. */
function ConditionBox({ condition, box, children }: { condition: Condition; box: Tone['box']; children?: ReactNode }) {
  return (
    <div style={{ ...BOX_STYLE, ...box }}>
      <p style={BOX_LEAD_STYLE}>{condition.text}</p>
      {condition.then.map((line) => (
        <p key={line} style={{ ...ITEM_TEXT_STYLE, marginTop: 6, fontSize: '0.94rem', lineHeight: 1.45 }}>
          {line}
        </p>
      ))}
      {children}
    </div>
  );
}

function NextStep({ text }: { text: string }) {
  const copy = useCoverageBundle().copy.result;
  return (
    <div style={{ marginTop: 10 }}>
      <div className="eyebrow" style={{ marginBottom: 1 }}>
        {copy.sections.next}
      </div>
      <p style={{ ...ITEM_TEXT_STYLE, fontWeight: 600, lineHeight: 1.4 }}>{text}</p>
    </div>
  );
}

/** Oregon's confirmed OHP dates, with the page they were read on. Green only while nobody can lose OHP. */
function DatesNote({ dates }: { dates: OhpDates }) {
  const { copy } = useCoverageBundle();
  const Icon = dates.ended ? CalendarClock : CalendarCheck;
  return (
    <div
      style={{
        marginTop: 10,
        padding: '8px 12px',
        borderRadius: 12,
        ...(dates.ended ? SUN_BOX : MOSS_BOX),
      }}
    >
      <p className="flex items-start" style={{ ...ITEM_TEXT_STYLE, gap: 8, fontSize: '0.92rem', lineHeight: 1.4 }}>
        <Icon
          size={16}
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: 2, color: dates.ended ? AMBER_TEXT : 'var(--moss-2)' }}
        />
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
        <span className="sr-only">{copy.rule.newTab}</span>
      </a>
    </div>
  );
}

/** The lines both programs give, said once. */
function SharedCard({ shared }: { shared: SharedView }) {
  const copy = useCoverageBundle().copy.result;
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
  const bundle = useCoverageBundle();
  const copy = bundle.copy.result;
  const headingId = useId();
  const { outcome } = view;
  const program = outcome.program;
  const keys = expanderKeys(view);
  const has = (key: (typeof keys)[number]) => keys.includes(key);
  const options = waysToMeet(outcome);
  const reasonRules = outcome.reasons.flatMap((reason) => reason.ruleIds);
  const optionRules = options.flatMap((option) => option.ruleIds);
  const groundRules = outcome.possibleGrounds.flatMap((ground) => ground.ruleIds);
  const timingRules = outcome.timing.flatMap((note) => note.ruleIds);

  return (
    <section className="rc-card" aria-labelledby={headingId} style={{ padding: '14px 18px 4px' }}>
      <h2 id={headingId} className="font-display" style={{ margin: '0 0 10px', fontSize: '1.2rem', lineHeight: 1.2, fontWeight: 500 }}>
        {fill(copy.detailsTitle, { program: bundle.copy.programShort[program] })}
      </h2>

      <Expander label={sectionTitle('why', program, bundle)} marks={<UncheckedMark ruleIds={reasonRules} />}>
        <ul style={LIST_STYLE}>
          {reasonRows(outcome, bundle).map(({ reason, mark, label }) => {
            const state = MARKS[mark];
            return (
              <li key={reason.key} className="flex items-start" style={{ gap: 10 }}>
                <state.Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3, color: state.color }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: state.color }}>{label}</div>
                  <p style={ITEM_TEXT_STYLE}>{reason.text}</p>
                  <RuleDetails ruleIds={reason.ruleIds} />
                </div>
              </li>
            );
          })}
        </ul>
      </Expander>

      {has('options') && (
        <Expander label={sectionTitle('options', program, bundle)} marks={<UncheckedMark ruleIds={optionRules} />}>
          <Bullets items={options} />
          <RuleDetails ruleIds={optionRules} />
        </Expander>
      )}

      {has('possible') && (
        <Expander label={sectionTitle('possible', program, bundle)} marks={<UncheckedMark ruleIds={groundRules} />}>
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
        <Expander label={sectionTitle('tell', program, bundle)}>
          <Bullets items={view.tellMore.map((text) => ({ key: text, text }))} />
        </Expander>
      )}

      {has('keep') && (
        <Expander label={sectionTitle('keep', program, bundle)}>
          <Bullets items={view.keep.map((text) => ({ key: text, text }))} />
        </Expander>
      )}

      {has('timing') && (
        <Expander label={sectionTitle('timing', program, bundle)} marks={<UncheckedMark ruleIds={timingRules} />}>
          <Bullets items={outcome.timing} />
          <RuleDetails ruleIds={timingRules} />
        </Expander>
      )}

      {has('caveats') && (
        <Expander label={sectionTitle('caveats', program, bundle)}>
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

function HoursMeter({ hours }: { hours: HoursPicture }) {
  const { total, gap } = hoursLines(hours, useCoverageBundle());
  return (
    <div style={{ marginTop: 12 }}>
      {hours.label && (
        <div className="eyebrow" style={{ marginBottom: 2 }}>
          {hours.label}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between" style={{ gap: '4px 10px' }}>
        <span className="font-display" style={{ fontSize: '1.15rem', lineHeight: 1.15, fontWeight: 500 }}>
          {total}
        </span>
        <span className="pill pill-sun-solid" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
          {gap}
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
            width: `${Math.min(100, (hours.counted / hours.required) * 100)}%`,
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
