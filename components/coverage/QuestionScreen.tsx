'use client';

import { useId, useRef, useState, type CSSProperties, type Ref, type SubmitEvent } from 'react';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';

import { fill, type CoverageAnswers, type Question } from '@/lib/coverage';

import { COVERAGE_COPY } from './copy';

const copy = COVERAGE_COPY.question;

type AnswerValue = CoverageAnswers[keyof CoverageAnswers];

const NONE = '__none__';
/** Counties are a long list of proper nouns: a native picker suits phones better than 37 rows. */
const SELECT_FROM = 8;

const HEADING_STYLE: CSSProperties = {
  fontSize: 'clamp(1.55rem, 4.6vw, 2rem)',
  lineHeight: 1.15,
  margin: 0,
  fontWeight: 500,
  letterSpacing: '-0.02em',
  // Keeps the heading clear of the sticky header when focus scrolls to it.
  scrollMarginTop: 96,
};

const HELP_STYLE: CSSProperties = {
  margin: '10px 0 0',
  color: 'var(--ink-2)',
  fontSize: '1rem',
  lineHeight: 1.55,
  maxWidth: 620,
};

interface Draft {
  /** `single` and `yes_no`. */
  choice: string;
  /** `multi`; holds `NONE` alone for "none of these". */
  picked: string[];
  /** `number`, as typed. */
  text: string;
}

function draftFrom(question: Question, value: AnswerValue): Draft {
  const draft: Draft = { choice: '', picked: [], text: '' };
  if (question.type === 'yes_no' && typeof value === 'boolean') draft.choice = value ? 'yes' : 'no';
  if (question.type === 'single' && typeof value === 'string') draft.choice = value;
  if (question.type === 'multi' && Array.isArray(value)) draft.picked = value.length > 0 ? [...value] : [NONE];
  if (question.type === 'number' && typeof value === 'number') draft.text = String(value);
  return draft;
}

type Parsed = { ok: true; value: AnswerValue } | { ok: false; error: string };

function parseNumber(question: Question, text: string): Parsed {
  const cleaned = text.replace(/[\s,$]/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { ok: false, error: copy.errors.number };
  if (question.unit === 'years' && cleaned.includes('.')) return { ok: false, error: copy.errors.whole };
  const value = Number(cleaned);
  const min = question.min ?? 0;
  const { max } = question;
  if (!Number.isFinite(value) || value < min || (max !== undefined && value > max)) {
    return {
      ok: false,
      error: max === undefined ? fill(copy.errors.atLeast, { min }) : fill(copy.errors.range, { min, max }),
    };
  }
  return { ok: true, value };
}

function parse(question: Question, draft: Draft): Parsed {
  switch (question.type) {
    case 'number':
      return parseNumber(question, draft.text);
    case 'yes_no':
      return draft.choice ? { ok: true, value: draft.choice === 'yes' } : { ok: false, error: copy.errors.pickOne };
    case 'single':
      return draft.choice
        ? { ok: true, value: draft.choice as AnswerValue }
        : { ok: false, error: copy.errors.pickOne };
    case 'multi':
      return draft.picked.length > 0
        ? { ok: true, value: draft.picked.filter((item) => item !== NONE) as AnswerValue }
        : { ok: false, error: copy.errors.pickSome };
  }
}

interface QuestionScreenProps {
  question: Question;
  /** The answer already given, when the person came back to this question. */
  value: AnswerValue;
  /** 1 for the first question. */
  number: number;
  /** The most questions any path asks. */
  max: number;
  headingRef: Ref<HTMLHeadingElement>;
  onAnswer: (value: AnswerValue) => void;
  onBack: () => void;
}

export function QuestionScreen({ question, value, number, max, headingRef, onAnswer, onBack }: QuestionScreenProps) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(question, value));
  const [error, setError] = useState<string | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const suffixId = useId();

  const change = (next: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setError(null);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parse(question, draft);
    if (parsed.ok) {
      onAnswer(parsed.value);
      return;
    }
    setError(parsed.error);
    controlsRef.current?.querySelector<HTMLElement>('input, select')?.focus();
  };

  const options = question.options ?? [];
  const asSelect = question.type === 'single' && options.length >= SELECT_FROM;
  const asGroup = question.type !== 'number' && !asSelect;
  const describedBy = [error ? errorId : null, question.help ? helpId : null].filter(Boolean).join(' ') || undefined;
  const suffix = (copy.suffix as Partial<Record<string, string>>)[question.id];

  const toggle = (optionValue: string, checked: boolean) => {
    if (optionValue === NONE) {
      change({ picked: checked ? [NONE] : [] });
      return;
    }
    const others = draft.picked.filter((item) => item !== NONE && item !== optionValue);
    change({ picked: checked ? [...others, optionValue] : others });
  };

  const help = question.help && (
    <p id={helpId} style={HELP_STYLE}>
      {question.help}
    </p>
  );

  const errorText = error && (
    <p
      id={errorId}
      role="alert"
      style={{ margin: '12px 0 0', color: 'var(--danger)', fontSize: '0.95rem', fontWeight: 600 }}
    >
      {error}
    </p>
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="rc-card rc-card-pad-lg">
        <Progress number={number} max={max} />

        <div className="rc-enter" style={{ marginTop: 26 }}>
          {asGroup ? (
            <fieldset aria-describedby={describedBy} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
              <legend style={{ padding: 0 }}>
                <h1 ref={headingRef} tabIndex={-1} className="font-display" style={HEADING_STYLE}>
                  {question.text}
                </h1>
              </legend>
              {help}
              <div ref={controlsRef} className="flex flex-col" style={{ gap: 10, marginTop: 22, maxWidth: 620 }}>
                {question.type === 'multi'
                  ? [...options, { value: NONE, label: question.noneLabel ?? '' }].map((option) => (
                      <label key={option.value} className="rc-option">
                        <input
                          type="checkbox"
                          checked={draft.picked.includes(option.value)}
                          onChange={(event) => toggle(option.value, event.target.checked)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))
                  : options.map((option) => (
                      <label key={option.value} className="rc-option">
                        <input
                          type="radio"
                          name={inputId}
                          value={option.value}
                          checked={draft.choice === option.value}
                          onChange={() => change({ choice: option.value })}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
              </div>
            </fieldset>
          ) : (
            <div>
              <h1 ref={headingRef} tabIndex={-1} className="font-display" style={HEADING_STYLE}>
                <label htmlFor={inputId}>{question.text}</label>
              </h1>
              {help}
              <div ref={controlsRef} style={{ marginTop: 22, maxWidth: 360 }}>
                {asSelect ? (
                  <select
                    id={inputId}
                    className="rc-input"
                    value={draft.choice}
                    onChange={(event) => change({ choice: event.target.value })}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    style={{ fontSize: '1.05rem' }}
                  >
                    <option value="">{copy.countyPlaceholder}</option>
                    {options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rc-input-group">
                    {question.unit === 'dollars' && (
                      <span aria-hidden="true" style={{ color: 'var(--ink-2)', fontSize: '1.3rem' }}>
                        {copy.dollarSign}
                      </span>
                    )}
                    <input
                      id={inputId}
                      type="text"
                      inputMode={question.unit === 'years' ? 'numeric' : 'decimal'}
                      autoComplete="off"
                      enterKeyHint="next"
                      className="tabular"
                      value={draft.text}
                      onChange={(event) => change({ text: event.target.value })}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={[describedBy, suffix ? suffixId : null].filter(Boolean).join(' ') || undefined}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        width: '100%',
                        border: 0,
                        outline: 'none',
                        background: 'transparent',
                        color: 'var(--ink)',
                        font: 'inherit',
                        fontSize: '1.3rem',
                        padding: '0.8rem 0',
                      }}
                    />
                    {suffix && (
                      <span id={suffixId} style={{ color: 'var(--ink-2)', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
                        {suffix}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          {errorText}
        </div>

        <div
          className="flex flex-wrap items-center justify-between"
          style={{ borderTop: '1px solid var(--rule)', marginTop: 32, paddingTop: 22, gap: 12 }}
        >
          <button type="button" className="rc-btn rc-btn-ghost" onClick={onBack}>
            <ArrowLeft size={14} aria-hidden="true" /> {copy.back}
          </button>
          <button type="submit" className="rc-btn rc-btn-primary" style={{ padding: '0.85rem 1.5rem', fontSize: '1rem' }}>
            {copy.next} <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p
        className="flex items-start justify-center"
        style={{ gap: 8, margin: '18px auto 0', maxWidth: 560, color: 'var(--ink-3)', fontSize: '0.86rem', lineHeight: 1.5 }}
      >
        <Lock size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
        <span>{copy.stays}</span>
      </p>
    </form>
  );
}

function Progress({ number, max }: { number: number; max: number }) {
  const label = fill(copy.progress, { n: number });
  const limit = fill(copy.progressLimit, { max });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between" style={{ gap: 8, marginBottom: 10 }}>
        <span className="pill pill-clay" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {label}
        </span>
        <span className="tag" style={{ fontSize: '0.8rem' }}>
          {limit}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={copy.progressLabel}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={number - 1}
        aria-valuetext={`${label}. ${limit}`}
        style={{
          height: 8,
          borderRadius: 999,
          background: 'var(--paper-2)',
          border: '1px solid var(--rule)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.min(100, (number / max) * 100)}%`,
            height: '100%',
            background: 'var(--rose)',
            borderRadius: 999,
            transition: 'width 0.3s ease-out',
          }}
        />
      </div>
    </div>
  );
}
