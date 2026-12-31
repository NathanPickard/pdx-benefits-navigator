'use client';

import type { CSSProperties, ReactNode } from 'react';
import { BadgeCheck, ChevronRight, ExternalLink } from 'lucide-react';

import { RULES, type RuleId } from '@/lib/coverage';

import { useCoverageBundle } from './BundleContext';
import { anyNotFinal, anyUnverified, checkedLine } from './resultLayout';

const SMALL_PILL_STYLE: CSSProperties = { fontSize: '0.72rem', padding: '0.15rem 0.55rem' };

export const SOURCE_LINK_STYLE: CSSProperties = {
  gap: 6,
  fontSize: '0.86rem',
  fontWeight: 600,
  color: 'oklch(0.40 0.10 150)',
  textDecoration: 'underline',
};

/** The "not settled yet" marker, shown wherever a sentence rests on such a rule. */
export function NotFinalPill() {
  const { copy } = useCoverageBundle();
  return (
    <span className="pill pill-sun" style={SMALL_PILL_STYLE}>
      {copy.result.notFinal}
    </span>
  );
}

/** The warning marks for a closed row: unchecked wording, and rules that are not settled. */
export function RuleMarks({ ruleIds, only }: { ruleIds: readonly RuleId[]; only?: 'unverified' }) {
  const copy = useCoverageBundle().copy.rule;
  return (
    <>
      {anyUnverified(ruleIds) && (
        <span className="pill pill-clay" style={SMALL_PILL_STYLE}>
          {copy.unverifiedTag}
        </span>
      )}
      {only !== 'unverified' && anyNotFinal(ruleIds) && <NotFinalPill />}
    </>
  );
}

interface ExpanderProps {
  label: string;
  /** Marks shown on the closed row, after the label. */
  marks?: ReactNode;
  /** `section` for a part of the result; `rule` for the smaller row under a sentence. */
  size?: 'section' | 'rule';
  children: ReactNode;
}

/**
 * A closed-by-default part of the result. It is a native `<details>`: Enter
 * and Space open it from the keyboard, and a screen reader says whether it is
 * open. The label is plain text, so the row is announced by its name.
 */
export function Expander({ label, marks, size = 'section', children }: ExpanderProps) {
  return (
    <details className={size === 'section' ? 'rc-disclosure rc-disclosure-section' : 'rc-disclosure'}>
      <summary>
        <ChevronRight size={size === 'section' ? 16 : 14} className="rc-disclosure-chevron" aria-hidden="true" />
        <span>{label}</span>
        {marks}
      </summary>
      <div style={{ padding: size === 'section' ? '2px 0 14px' : '4px 0 10px' }}>{children}</div>
    </details>
  );
}

/**
 * The rules behind a sentence: each one's quote, citation and source link.
 * A checked rule says so in small print beside its link. A rule that is
 * unchecked or not settled says so on the closed row as well, so a warning
 * never depends on opening it.
 *
 * The quote and the citation are the law's and the agency's own words. They
 * stay in English in every language and are marked `lang="en"`, so a screen
 * reader reads them in English; a line above them says so.
 */
export function RuleDetails({ ruleIds }: { ruleIds: readonly RuleId[] }) {
  const bundle = useCoverageBundle();
  const copy = bundle.copy.rule;
  const notes: Partial<Record<RuleId, string>> = bundle.strings.ruleNotes;
  const unique = [...new Set(ruleIds)];
  if (unique.length === 0) return null;

  return (
    <Expander label={copy.summary} size="rule" marks={<RuleMarks ruleIds={unique} />}>
      <div className="flex flex-col" style={{ gap: 12 }}>
        {bundle.language !== 'en' && (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-2)' }}>{copy.quotesInEnglish}</p>
        )}
        {unique.map((id) => {
          const rule = RULES[id];
          const checked = checkedLine(rule, bundle);
          return (
            <div key={id} className="rc-card-soft" style={{ padding: '14px 16px' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--ink)' }}>
                {bundle.strings.ruleLabels[id]}
              </div>
              <blockquote
                lang="en"
                style={{
                  margin: '8px 0',
                  paddingLeft: 12,
                  borderLeft: '3px solid var(--rule-3)',
                  color: 'var(--ink-2)',
                  fontSize: '0.88rem',
                  lineHeight: 1.55,
                  overflowWrap: 'anywhere',
                }}
              >
                {rule.quote}
              </blockquote>
              <div className="tag" lang="en" style={{ overflowWrap: 'anywhere' }}>
                {rule.citation}
              </div>
              {rule.status === 'not_final' && (
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink-2)' }}>
                  <strong>{copy.notFinal}</strong> {notes[id] ?? rule.note}
                </p>
              )}
              {checked ? (
                <p className="flex items-start" style={{ gap: 6, margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--ink-2)' }}>
                  <BadgeCheck size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{checked}</span>
                </p>
              ) : (
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink-2)', fontWeight: 600 }}>
                  {copy.unverified}
                </p>
              )}
              <a
                href={rule.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
                style={{ ...SOURCE_LINK_STYLE, marginTop: 6 }}
              >
                {copy.source}
                <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only">{copy.newTab}</span>
              </a>
            </div>
          );
        })}
      </div>
    </Expander>
  );
}
