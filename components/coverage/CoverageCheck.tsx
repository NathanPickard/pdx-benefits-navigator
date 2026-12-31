'use client';

import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock, Languages, Lock, Scale } from 'lucide-react';

import { LanguageToggle } from '@/components/results/LanguageToggle';
import { QUESTION_IDS, evaluateCoverage, questionPath, type CoverageAnswers, type Question } from '@/lib/coverage';
import type { LanguageCode } from '@/lib/i18n';

import { CoverageBundleProvider, useCoverageBundle } from './BundleContext';
import { coverageBundle, coverageLanguages } from './bundles';
import { restoreState, snapshotState, type CoverageCheckState } from './checkState';
import { EMPTY_PERSON, type PersonForm } from './documentInputs';
import { QuestionScreen } from './QuestionScreen';
import { ResultsScreen } from './ResultsScreen';

const INTRO_ICONS = [Clock, Lock, Scale] as const;

interface CoverageCheckProps {
  /**
   * A snapshot from an earlier `onStateChange`, to carry on where the person
   * was. Read once, when the check first shows. It is checked before use, so
   * a host may pass back whatever it kept.
   */
  initialState?: CoverageCheckState | null;
  /**
   * Called with a plain-JSON snapshot each time the person moves: their
   * answers, the screen they are on, and whether the result is showing. It
   * never carries what they type for the papers.
   */
  onStateChange?: (state: CoverageCheckState) => void;
  /**
   * The day the result is for, as an ISO date (`2026-12-31`). Only dated
   * Oregon facts read it: the SNAP county list and the last day nobody loses
   * OHP for the rule. Left out, it is today's date in Oregon, which is what
   * the site uses; a host or a test passes it to pin a day.
   */
  today?: string;
  /**
   * The language to show the check in. A language with no bundle shows in
   * English. Left out, the check keeps the choice itself and starts in English.
   */
  language?: LanguageCode;
  /** Called when the person picks a language on the switch. The page keeps the choice in its address. */
  onLanguageChange?: (language: LanguageCode) => void;
}

/**
 * The whole "keep your coverage" check. Answers and typed details live in this
 * component's state and nowhere else: no storage, no cookie, no URL, no
 * request. A refresh starts over.
 *
 * The state props are for a host that reloads its own frame (the static preview
 * copy). The site passes neither, so on the site nothing about the person
 * leaves this component and the result is always for the real day.
 *
 * The language is the one thing the site passes in: it lives in the page's
 * address (`?lang=`), and it says nothing about the person's answers. The
 * answers, the place in the check and the typed details are state of this
 * component, so changing the language keeps all three.
 */
export function CoverageCheck({ initialState, onStateChange, today, language, onLanguageChange }: CoverageCheckProps) {
  const [ownLanguage, setOwnLanguage] = useState<LanguageCode>('en');
  const bundle = coverageBundle(language ?? ownLanguage);
  const { strings } = bundle;
  const changeLanguage = (next: LanguageCode) => {
    if (language === undefined) setOwnLanguage(next);
    onLanguageChange?.(next);
  };

  // The page's language for screen readers and the browser. The root layout
  // stays mounted when a link leaves this page, so the cleanup puts back the
  // English the other pages are written in. The results page does the same.
  useEffect(() => {
    document.documentElement.lang = bundle.language;
    return () => {
      document.documentElement.lang = 'en';
    };
  }, [bundle.language]);

  const [restored] = useState(() => restoreState(initialState));
  const [started, setStarted] = useState(restored?.started ?? false);
  const [answers, setAnswers] = useState<CoverageAnswers>(restored?.answers ?? {});
  /** Index of an earlier question the person went back to; null at the first unanswered one. */
  const [cursor, setCursor] = useState<number | null>(restored?.cursor ?? null);
  const [person, setPerson] = useState<PersonForm>(EMPTY_PERSON);

  // The same day goes to the questions and to the result, so they cannot disagree.
  const path = useMemo(() => questionPath(answers, { today, strings }), [answers, today, strings]);
  const index = cursor ?? path.answered.length;
  const question: Question | null = path.answered[index] ?? path.next;
  const result = useMemo(
    () => (question === null ? evaluateCoverage(path.answers, { today, strings }) : null),
    [question, path.answers, today, strings]
  );

  const view = !started ? 'intro' : question ? `question:${question.id}` : 'result';

  const snapshot = useMemo(() => snapshotState({ started, answers, index }), [started, answers, index]);
  useEffect(() => {
    onStateChange?.(snapshot);
  }, [snapshot, onStateChange]);

  // Each new screen moves focus to its heading, so it is announced and the
  // next Tab lands on the screen's first control. The first screen is left
  // alone: taking focus on page load would skip the site header.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownView = useRef(view);
  useEffect(() => {
    if (shownView.current === view) return;
    shownView.current = view;
    headingRef.current?.focus();
  }, [view]);

  const answer = (id: Question['id'], value: CoverageAnswers[keyof CoverageAnswers]) => {
    const nextAnswers = { ...answers, [id]: value };
    const answered = questionPath(nextAnswers, { today }).answered.length;
    setAnswers(nextAnswers);
    // Later answers kept from before are shown again one by one, so the
    // person sees every answer the result will rest on.
    setCursor(index + 1 < answered ? index + 1 : null);
  };

  const back = () => {
    if (index === 0) setStarted(false);
    else setCursor(index - 1);
  };

  const startOver = () => {
    setAnswers({});
    setCursor(null);
    setPerson(EMPTY_PERSON);
    setStarted(false);
  };

  const languages = coverageLanguages();

  return (
    <CoverageBundleProvider value={bundle}>
      <main className="rc-container rc-page-pad" style={{ maxWidth: 880 }}>
        <div className="flex flex-wrap items-start justify-between" style={{ gap: '10px 16px', marginBottom: 20 }}>
          <Link href="/" className="rc-btn rc-btn-ghost rc-btn-sm">
            <ArrowLeft size={14} aria-hidden="true" /> {bundle.copy.backHome}
          </Link>
          {/* Only languages with a bundle are offered, so the switch never leads to an untranslated page. */}
          {languages.length > 1 && (
            <LanguageToggle
              languages={languages}
              current={bundle.language}
              pendingLanguage={null}
              groupLabel={bundle.copy.language.choose}
              translatingLabel=""
              onChange={changeLanguage}
            />
          )}
        </div>
        {bundle.language !== 'en' && <TranslationNotice />}

        {!started && <Intro headingRef={headingRef} onStart={() => setStarted(true)} />}

        {started && question && (
          <QuestionScreen
            key={question.id}
            question={question}
            value={answers[question.id]}
            number={index + 1}
            max={QUESTION_IDS.length}
            headingRef={headingRef}
            onAnswer={(value) => answer(question.id, value)}
            onBack={back}
          />
        )}

        {started && result && (
          <ResultsScreen
            result={result}
            answers={path.answers}
            person={person}
            onPersonChange={setPerson}
            headingRef={headingRef}
            onBack={back}
            onStartOver={startOver}
          />
        )}
      </main>
    </CoverageBundleProvider>
  );
}

/** Says, in the language of the page, that the wording is a machine translation nobody has checked yet. */
function TranslationNotice() {
  const { copy } = useCoverageBundle();
  return (
    <p
      className="rc-card-flat flex items-start"
      style={{ gap: 10, margin: '0 0 16px', padding: '12px 16px', color: 'var(--ink)', fontSize: '0.92rem', lineHeight: 1.5 }}
    >
      <Languages size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3, color: 'var(--ink-2)' }} />
      <span>{copy.language.notice}</span>
    </p>
  );
}

function Intro({ headingRef, onStart }: { headingRef: Ref<HTMLHeadingElement>; onStart: () => void }) {
  const copy = useCoverageBundle().copy.intro;
  return (
    <div className="rc-card rc-card-pad-lg rc-enter">
      <div className="flex flex-wrap items-center" style={{ gap: 8, marginBottom: 20 }}>
        {copy.pills.map((pill, i) => (
          <span key={pill} className={`pill ${['pill-rose', 'pill-sky', 'pill-moss'][i % 3]}`}>
            {pill}
          </span>
        ))}
      </div>

      <div className="eyebrow mb-2">{copy.eyebrow}</div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display"
        style={{
          fontSize: 'clamp(2rem, 6vw, 3rem)',
          lineHeight: 1.06,
          margin: 0,
          fontWeight: 500,
          letterSpacing: '-0.025em',
          scrollMarginTop: 96,
        }}
      >
        {copy.title}
      </h1>
      <p style={{ margin: '18px 0 0', color: 'var(--ink-2)', fontSize: '1.08rem', lineHeight: 1.6, maxWidth: 640 }}>
        {copy.lead}
      </p>

      <ul className="flex flex-col" style={{ listStyle: 'none', margin: '26px 0 0', padding: 0, gap: 10, maxWidth: 640 }}>
        {copy.points.map((point, i) => {
          const Icon = INTRO_ICONS[i % INTRO_ICONS.length];
          return (
            <li key={point.title} className="rc-card-soft flex items-start" style={{ padding: '16px 16px 14px', gap: 12 }}>
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-flex',
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: 'var(--card-rose)',
                  color: 'var(--moss-2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{point.title}</div>
                <p style={{ margin: '4px 0 0', color: 'var(--ink-2)', fontSize: '0.94rem', lineHeight: 1.55 }}>
                  {point.body}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center" style={{ gap: '12px 18px', marginTop: 28 }}>
        <button
          type="button"
          className="rc-btn rc-btn-rose"
          onClick={onStart}
          style={{ padding: '0.95rem 1.6rem', fontSize: '1.02rem' }}
        >
          {copy.start} <ArrowRight size={16} aria-hidden="true" />
        </button>
        <span style={{ color: 'var(--ink-2)', fontSize: '0.92rem' }}>{copy.who}</span>
      </div>
    </div>
  );
}
