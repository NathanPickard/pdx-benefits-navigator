'use client';

import { useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CalendarDays, ChevronRight, Download, FileText, ListChecks, Lock } from 'lucide-react';

import { evaluateCoverage, fill, type CoverageAnswers, type CoverageResult, type ProgramId } from '@/lib/coverage';
import { COVERAGE_CONTACTS } from '@/lib/coverage/contacts';
import {
  buildExemptionLetter,
  buildHoursLog,
  buildNextSteps,
  downloadCoveragePacket,
  preloadCoverageDocuments,
  type DocumentModel,
  type Notice,
} from '@/lib/coverage/documents';

import { useCoverageBundle } from './BundleContext';
import { ENGLISH_BUNDLE } from './bundles';
import {
  contactsReadLine,
  currentMonthValue,
  exemptionLetterInputs,
  formatPay,
  hoursLogInput,
  hoursOutcomes,
  initiallyExcluded,
  letterReasons,
  monthChoices,
  nextStepsInput,
  personDetails,
  reportingWays,
  usualMonthlyPay,
  type LetterReason,
  type PersonForm,
} from './documentInputs';
import { longDate } from './resultLayout';

type Paper = 'letter' | 'log' | 'steps';

interface PaperStatus {
  state: 'idle' | 'working' | 'done' | 'failed';
  /** What the page could not print as typed. */
  notices: Notice[];
}

const IDLE: PaperStatus = { state: 'idle', notices: [] };

const LABEL_STYLE: CSSProperties = {
  display: 'block',
  marginBottom: 6,
  fontWeight: 600,
  fontSize: '0.92rem',
  color: 'var(--ink)',
};

const NOTE_STYLE: CSSProperties = { margin: 0, color: 'var(--ink-2)', fontSize: '0.88rem', lineHeight: 1.55 };

const SMALL_PILL_STYLE: CSSProperties = { fontSize: '0.72rem', padding: '0.15rem 0.55rem' };

interface PapersProps {
  result: CoverageResult;
  answers: CoverageAnswers;
  /** Held by the parent so the details survive a trip back to the questions. */
  person: PersonForm;
  onPersonChange: (person: PersonForm) => void;
}

/**
 * The take-away documents. Everything typed here stays in this component's
 * state and goes only into the PDF built on the device.
 *
 * The papers are in English in every language. The words on this screen come
 * from the page's bundle; the words that are printed come from the English
 * one, and from the same answers evaluated in English.
 */
export function Papers({ result, answers, person, onPersonChange }: PapersProps) {
  const bundle = useCoverageBundle();
  const copy = bundle.copy.papers;
  const headingId = useId();
  const [status, setStatus] = useState<Record<Paper, PaperStatus>>({ letter: IDLE, log: IDLE, steps: IDLE });

  const paperResult = useMemo(
    () => (bundle.language === 'en' ? result : evaluateCoverage(answers, { today: result.today })),
    [bundle.language, result, answers]
  );
  // What the person reads and ticks, in the page's language.
  const reasons = useMemo(
    () => result.programs.flatMap((outcome) => letterReasons(outcome, undefined, bundle)),
    [result, bundle]
  );
  // The same reasons, with the same ids, as the letter prints them.
  const paperReasons = useMemo(() => paperResult.programs.flatMap((outcome) => letterReasons(outcome)), [paperResult]);
  // On a result we cannot tell, each reason waits for the person to tick it.
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(() => initiallyExcluded(reasons));
  const noneChosen = reasons.length > 0 && reasons.every((reason) => excluded.has(reason.id));
  const mustChoose = reasons.some((reason) => !reason.preselected);
  const [sendProof, setSendProof] = useState(false);
  // Checked citations go on the letter unless the person takes them off;
  // unchecked ones stay off unless the person adds them.
  const citationsVerified = reasons.every((reason) => reason.citationVerified);
  const citationsChecked = reasons.map((reason) => reason.citationChecked).sort()[0] ?? null;
  const [addCitations, setAddCitations] = useState(citationsVerified);
  const ways = useMemo(
    () => reportingWays(result.programs.map((outcome) => outcome.program), undefined, bundle),
    [result, bundle]
  );

  const logOutcomes = useMemo(() => hoursOutcomes(result), [result]);
  const [today] = useState(() => new Date());
  const months = useMemo(() => monthChoices(today, bundle.locale), [today, bundle.locale]);
  const [monthValue, setMonthValue] = useState(() => currentMonthValue(today));
  const [prefilled, setPrefilled] = useState(false);

  const preloaded = useRef(false);
  const preload = () => {
    if (preloaded.current) return;
    preloaded.current = true;
    preloadCoverageDocuments();
  };

  const make = async (paper: Paper, build: () => DocumentModel[], packetName?: string) => {
    if (status[paper].state === 'working') return;
    setStatus((current) => ({ ...current, [paper]: { state: 'working', notices: [] } }));
    try {
      const models = build();
      await downloadCoveragePacket(models, models.length === 1 ? models[0].fileName : packetName);
      const notices = models.flatMap((model) => model.notices);
      setStatus((current) => ({ ...current, [paper]: { state: 'done', notices } }));
    } catch {
      setStatus((current) => ({ ...current, [paper]: { state: 'failed', notices: [] } }));
    }
  };

  const details = personDetails(person);
  const letterPrograms = [...new Set(reasons.map((reason) => reason.program))];
  const letterOrgs = [...new Set(letterPrograms.map((program) => COVERAGE_CONTACTS.programs[program].org))];
  const month = months.find((choice) => choice.value === monthValue) ?? months[0];
  const pay = usualMonthlyPay(answers);

  const makeLetter = () =>
    make(
      'letter',
      () =>
        exemptionLetterInputs(paperReasons, details, {
          included: new Set(reasons.filter((reason) => !excluded.has(reason.id)).map((reason) => reason.id)),
          sendProof,
          addCitations,
        }).map((input) => buildExemptionLetter(input)),
      ENGLISH_BUNDLE.copy.papers.letter.fileName
    );

  const makeLog = () =>
    make('log', () => [buildHoursLog(hoursLogInput({ outcomes: logOutcomes, answers, person: details, month, prefilled }))]);

  const makeSteps = () => make('steps', () => [buildNextSteps(nextStepsInput(paperResult, details))]);

  const toggleReason = (id: string, include: boolean) => {
    setExcluded((current) => {
      const next = new Set(current);
      if (include) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section aria-labelledby={headingId} onPointerEnter={preload} onFocusCapture={preload} style={{ marginTop: 12 }}>
      <div className="eyebrow mb-2">{copy.eyebrow}</div>
      <h2
        id={headingId}
        className="font-display"
        style={{ fontSize: 'clamp(1.5rem, 4.4vw, 1.9rem)', lineHeight: 1.15, margin: 0, fontWeight: 500, letterSpacing: '-0.02em' }}
      >
        {copy.title}
      </h2>
      <p style={{ ...NOTE_STYLE, marginTop: 8, fontSize: '0.98rem' }}>{copy.lead}</p>
      {bundle.language !== 'en' && (
        <p style={{ ...NOTE_STYLE, marginTop: 6, fontSize: '0.98rem', color: 'var(--ink)', fontWeight: 600 }}>
          {copy.inEnglish}
        </p>
      )}

      <PersonFields person={person} onChange={onPersonChange} />

      <div className="flex flex-col" style={{ gap: 16, marginTop: 20 }}>
        {reasons.length > 0 && (
          <PaperCard
            Icon={FileText}
            title={copy.letter.title}
            body={copy.letter.body}
            button={copy.letter.button}
            status={status.letter}
            onMake={makeLetter}
            blocked={noneChosen ? copy.letter.noReasons : undefined}
          >
            {mustChoose && <p style={{ ...NOTE_STYLE, color: 'var(--ink)', fontWeight: 600 }}>{copy.letter.chooseReasons}</p>}
            {letterPrograms.map((program) => (
              <ReasonChoices
                key={program}
                program={program}
                reasons={reasons.filter((reason) => reason.program === program)}
                excluded={excluded}
                onToggle={toggleReason}
              />
            ))}
            <div className="flex flex-col" style={{ gap: 10 }}>
              <label className="rc-option">
                <input type="checkbox" checked={sendProof} onChange={(event) => setSendProof(event.target.checked)} />
                <span>
                  <span style={{ fontWeight: 600 }}>{copy.letter.sendProof}</span>
                  <span style={{ display: 'block', ...NOTE_STYLE }}>{copy.letter.sendProofHint}</span>
                </span>
              </label>
              <label className="rc-option">
                <input
                  type="checkbox"
                  checked={addCitations}
                  onChange={(event) => setAddCitations(event.target.checked)}
                />
                <span>
                  <span style={{ fontWeight: 600 }}>{copy.letter.citations}</span>
                  <span style={{ display: 'block', ...NOTE_STYLE }}>
                    {citationsVerified && citationsChecked
                      ? fill(copy.letter.citationsChecked, { date: longDate(citationsChecked, bundle.locale) })
                      : copy.letter.citationsUnverified}
                  </span>
                </span>
              </label>
            </div>
            <div>
              {letterOrgs.length === 1 && letterPrograms.length > 1 ? (
                <p style={NOTE_STYLE}>{fill(copy.letter.addressedToAll, { org: letterOrgs[0] })}</p>
              ) : (
                letterPrograms.map((program) => (
                  <p key={program} style={NOTE_STYLE}>
                    {fill(copy.letter.addressedTo, {
                      program: bundle.copy.programShort[program],
                      org: COVERAGE_CONTACTS.programs[program].org,
                    })}
                  </p>
                ))
              )}
              {!COVERAGE_CONTACTS.verified && (
                <p style={{ ...NOTE_STYLE, fontWeight: 600 }}>{copy.letter.addresseeUnverified}</p>
              )}
              {letterPrograms.length > 1 && <p style={NOTE_STYLE}>{copy.letter.twoLetters}</p>}
              <p style={NOTE_STYLE}>{copy.letter.howToSend}</p>
            </div>
          </PaperCard>
        )}

        {logOutcomes.length > 0 && (
          <PaperCard
            Icon={CalendarDays}
            title={copy.log.title}
            body={copy.log.body}
            button={copy.log.button}
            status={status.log}
            onMake={makeLog}
          >
            <MonthField months={months} value={monthValue} onChange={setMonthValue} />
            <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
              <legend style={{ ...LABEL_STYLE, padding: 0 }}>{copy.log.mode}</legend>
              <div className="flex flex-col" style={{ gap: 10 }}>
                <label className="rc-option">
                  <input type="radio" name={`${headingId}-log-mode`} checked={!prefilled} onChange={() => setPrefilled(false)} />
                  <span>
                    <span style={{ fontWeight: 600 }}>{copy.log.blank}</span>
                    <span style={{ display: 'block', ...NOTE_STYLE }}>{copy.log.blankHint}</span>
                  </span>
                </label>
                <label className="rc-option">
                  <input type="radio" name={`${headingId}-log-mode`} checked={prefilled} onChange={() => setPrefilled(true)} />
                  <span>
                    <span style={{ fontWeight: 600 }}>{copy.log.prefilled}</span>
                    <span style={{ display: 'block', ...NOTE_STYLE }}>
                      {copy.log.prefilledHint}{' '}
                      {pay !== undefined && `${fill(copy.log.prefilledPay, { pay: formatPay(pay) })} `}
                      {copy.log.rowsStayEmpty}
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>
          </PaperCard>
        )}

        <PaperCard
          Icon={ListChecks}
          title={copy.steps.title}
          body={copy.steps.body}
          button={copy.steps.button}
          status={status.steps}
          onMake={makeSteps}
        >
          <div>
            <h4 style={{ ...LABEL_STYLE, margin: '0 0 8px' }}>{copy.steps.waysTitle}</h4>
            <ul className="flex flex-col" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 10 }}>
              {ways.map((way) => (
                <li key={way.id} style={NOTE_STYLE}>
                  <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{way.label}: </span>
                  {way.href ? (
                    <a
                      href={way.href}
                      className="tabular"
                      style={{ fontWeight: 600, color: 'oklch(0.40 0.10 150)', textDecoration: 'underline', overflowWrap: 'anywhere' }}
                      {...(way.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {way.value}
                      {way.href.startsWith('http') && <span className="sr-only"> {bundle.copy.rule.newTab}</span>}
                    </a>
                  ) : (
                    <span style={{ color: 'var(--ink)' }}>{way.value}</span>
                  )}
                  {way.note && <span style={{ display: 'block' }}>{way.note}</span>}
                </li>
              ))}
            </ul>
            {COVERAGE_CONTACTS.verified && <p style={{ ...NOTE_STYLE, marginTop: 10 }}>{contactsReadLine(undefined, bundle)}</p>}
          </div>
        </PaperCard>
      </div>
    </section>
  );
}

/* ─────────────────────── Pieces ─────────────────────── */

function PersonFields({ person, onChange }: { person: PersonForm; onChange: (person: PersonForm) => void }) {
  const copy = useCoverageBundle().copy.papers;
  const id = useId();
  const set = (field: keyof PersonForm) => (event: { target: { value: string } }) =>
    onChange({ ...person, [field]: event.target.value });

  return (
    <fieldset
      className="rc-card-soft"
      style={{ margin: '20px 0 0', padding: '18px 20px 16px', minWidth: 0 }}
      aria-describedby={`${id}-note`}
    >
      <legend
        className="font-display"
        style={{ float: 'left', width: '100%', padding: 0, marginBottom: 6, fontSize: '1.2rem', fontWeight: 500 }}
      >
        {copy.details.legend}
      </legend>
      <p id={`${id}-note`} className="flex items-start" style={{ ...NOTE_STYLE, clear: 'both', gap: 8 }}>
        <Lock size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 4 }} />
        <span>{copy.details.note}</span>
      </p>
      <div className="rc-cols-2" style={{ marginTop: 14 }}>
        <div>
          <label htmlFor={`${id}-name`} style={LABEL_STYLE}>
            {copy.details.name}
          </label>
          <input
            id={`${id}-name`}
            className="rc-input"
            type="text"
            autoComplete="name"
            value={person.name}
            onChange={set('name')}
          />
        </div>
        <div>
          <label htmlFor={`${id}-case`} style={LABEL_STYLE}>
            {copy.details.caseNumber}
          </label>
          <input
            id={`${id}-case`}
            className="rc-input"
            type="text"
            autoComplete="off"
            value={person.caseNumber}
            onChange={set('caseNumber')}
          />
        </div>
      </div>
      <details className="rc-disclosure" style={{ marginTop: 8 }}>
        <summary>
          <ChevronRight size={14} className="rc-disclosure-chevron" aria-hidden="true" />
          <span>{copy.details.more}</span>
        </summary>
        <div className="rc-cols-2" style={{ marginTop: 6 }}>
          <div>
            <label htmlFor={`${id}-dob`} style={LABEL_STYLE}>
              {copy.details.dateOfBirth}
            </label>
            <input
              id={`${id}-dob`}
              className="rc-input"
              type="date"
              autoComplete="bday"
              value={person.dateOfBirth}
              onChange={set('dateOfBirth')}
            />
          </div>
          <div>
            <label htmlFor={`${id}-phone`} style={LABEL_STYLE}>
              {copy.details.phone}
            </label>
            <input
              id={`${id}-phone`}
              className="rc-input"
              type="tel"
              autoComplete="tel"
              value={person.phone}
              onChange={set('phone')}
            />
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <label htmlFor={`${id}-address`} style={LABEL_STYLE}>
            {copy.details.address}
          </label>
          <textarea
            id={`${id}-address`}
            className="rc-input"
            rows={2}
            autoComplete="street-address"
            aria-describedby={`${id}-address-hint`}
            value={person.address}
            onChange={set('address')}
          />
          <p id={`${id}-address-hint`} style={{ ...NOTE_STYLE, marginTop: 4 }}>
            {copy.details.addressHint}
          </p>
        </div>
      </details>
    </fieldset>
  );
}

interface ReasonChoicesProps {
  program: ProgramId;
  reasons: LetterReason[];
  excluded: ReadonlySet<string>;
  onToggle: (id: string, include: boolean) => void;
}

function ReasonChoices({ program, reasons, excluded, onToggle }: ReasonChoicesProps) {
  const bundle = useCoverageBundle();
  const copy = bundle.copy.papers;
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <legend style={{ ...LABEL_STYLE, padding: 0 }}>
        {fill(copy.letter.reasons, { program: bundle.copy.programShort[program] })}
      </legend>
      <div className="flex flex-col" style={{ gap: 10 }}>
        {reasons.map((reason) => (
          <label key={reason.id} className="rc-option">
            <input
              type="checkbox"
              checked={!excluded.has(reason.id)}
              onChange={(event) => onToggle(reason.id, event.target.checked)}
            />
            <span style={{ minWidth: 0 }}>
              <span style={{ fontWeight: 600 }}>{reason.label}</span>
              {reason.certainty !== 'direct' && (
                <span className="pill pill-sky" style={{ ...SMALL_PILL_STYLE, marginLeft: 8 }}>
                  {bundle.copy.result.certainty[reason.certainty]}
                </span>
              )}
              <span style={{ display: 'block', marginTop: 4, ...NOTE_STYLE }}>
                {copy.letter.proofHelps} {reason.proofHint}
              </span>
              <span style={{ display: 'block', marginTop: 4, ...NOTE_STYLE, overflowWrap: 'anywhere' }}>
                {copy.letter.citationLabel} <span lang="en">{reason.citation}</span>
                {!reason.citationVerified && (
                  <span className="pill pill-clay" style={{ ...SMALL_PILL_STYLE, marginLeft: 8 }}>
                    {bundle.copy.rule.unverifiedTag}
                  </span>
                )}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface MonthFieldProps {
  months: ReturnType<typeof monthChoices>;
  value: string;
  onChange: (value: string) => void;
}

function MonthField({ months, value, onChange }: MonthFieldProps) {
  const copy = useCoverageBundle().copy.papers;
  const id = useId();
  return (
    <div style={{ maxWidth: 320 }}>
      <label htmlFor={id} style={LABEL_STYLE}>
        {copy.log.month}
      </label>
      <select id={id} className="rc-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {months.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface PaperCardProps {
  Icon: typeof FileText;
  title: string;
  body: string;
  button: string;
  status: PaperStatus;
  onMake: () => void;
  /** Why the paper cannot be made yet. The button stays in the tab order and says this instead. */
  blocked?: string;
  children?: ReactNode;
}

function PaperCard({ Icon, title, body, button, status, onMake, blocked, children }: PaperCardProps) {
  const bundle = useCoverageBundle();
  const copy = bundle.copy.papers;
  const working = status.state === 'working';
  const message = blocked ?? { idle: '', working: copy.working, done: copy.done, failed: copy.failed }[status.state];
  // The paper words its own notices in English. Another language says the same by notice code.
  const notices = [
    ...new Set(
      status.notices.map((notice) => (bundle.language === 'en' ? notice.message : copy.notices[notice.code]))
    ),
  ];

  return (
    <div className="rc-card rc-card-pad-lg">
      <div className="flex items-start" style={{ gap: 12 }}>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            width: 38,
            height: 38,
            borderRadius: 12,
            background: 'var(--rose-soft)',
            color: 'oklch(0.40 0.10 150)',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={19} />
        </span>
        <div style={{ minWidth: 0 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: '1.3rem', lineHeight: 1.2, fontWeight: 500 }}>
            {title}
          </h3>
          <p style={{ ...NOTE_STYLE, marginTop: 4, fontSize: '0.95rem' }}>{body}</p>
        </div>
      </div>

      {children && (
        <div className="flex flex-col" style={{ gap: 16, marginTop: 16 }}>
          {children}
        </div>
      )}

      <div className="flex flex-wrap items-center" style={{ gap: '10px 14px', marginTop: 18 }}>
        <button
          type="button"
          className="rc-btn rc-btn-rose"
          onClick={blocked ? undefined : onMake}
          aria-disabled={working || blocked !== undefined || undefined}
          style={{ padding: '0.85rem 1.3rem', whiteSpace: 'normal', lineHeight: 1.2, textAlign: 'left' }}
        >
          <Download size={15} aria-hidden="true" style={{ flexShrink: 0 }} /> {button}
        </button>
        <span style={{ color: 'var(--ink-2)', fontSize: '0.86rem', fontWeight: 600 }}>
          {bundle.copy.standingLine}
        </span>
      </div>

      {/* Always mounted, so each change to its text is read out. */}
      <div role="status" style={{ marginTop: message ? 10 : 0 }}>
        {message && (
          <p
            style={{
              margin: 0,
              fontSize: '0.92rem',
              fontWeight: 600,
              color: status.state === 'failed' ? 'var(--danger)' : 'var(--ink)',
            }}
          >
            {message}
          </p>
        )}
        {notices.map((notice) => (
          <p key={notice} style={{ ...NOTE_STYLE, marginTop: 6, color: 'var(--ink)' }}>
            {notice}
          </p>
        ))}
      </div>
    </div>
  );
}
