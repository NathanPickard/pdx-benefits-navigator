import { ChevronRight, ExternalLink } from 'lucide-react';

import { RULES, type RuleId } from '@/lib/coverage';

import { COVERAGE_COPY } from './copy';

const copy = COVERAGE_COPY.rule;

export function anyUnverified(ruleIds: readonly RuleId[]): boolean {
  return ruleIds.some((id) => !RULES[id].verified);
}

export function anyNotFinal(ruleIds: readonly RuleId[]): boolean {
  return ruleIds.some((id) => RULES[id].status === 'not_final');
}

/** The "not settled yet" marker, shown wherever a sentence rests on such a rule. */
export function NotFinalPill() {
  return (
    <span className="pill pill-sun" style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem' }}>
      {COVERAGE_COPY.result.notFinal}
    </span>
  );
}

interface RuleDetailsProps {
  ruleIds: readonly RuleId[];
  /** Replaces "The rule in the law's words" when the rules back a whole section. */
  summary?: string;
}

/**
 * The rules behind a sentence: each one's quote, citation and source link.
 * A rule that is unchecked or not settled says so on the closed row as well,
 * so the warning never depends on opening it.
 */
export function RuleDetails({ ruleIds, summary = copy.summary }: RuleDetailsProps) {
  const unique = [...new Set(ruleIds)];
  if (unique.length === 0) return null;

  return (
    <details className="rc-disclosure">
      <summary>
        <ChevronRight size={14} className="rc-disclosure-chevron" aria-hidden="true" />
        <span>{summary}</span>
        {anyUnverified(unique) && (
          <span className="pill pill-clay" style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem' }}>
            {copy.unverifiedTag}
          </span>
        )}
        {anyNotFinal(unique) && <NotFinalPill />}
      </summary>
      <div className="flex flex-col" style={{ gap: 12, margin: '4px 0 10px' }}>
        {unique.map((id) => {
          const rule = RULES[id];
          return (
            <div key={id} className="rc-card-soft" style={{ padding: '14px 16px' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--ink)' }}>{rule.label}</div>
              <blockquote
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
              <div className="tag" style={{ overflowWrap: 'anywhere' }}>
                {rule.citation}
              </div>
              {!rule.verified && (
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink-2)', fontWeight: 600 }}>
                  {copy.unverified}
                </p>
              )}
              {rule.status === 'not_final' && (
                <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink-2)' }}>
                  <strong>{copy.notFinal}</strong> {rule.note}
                </p>
              )}
              <a
                href={rule.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
                style={{
                  gap: 6,
                  marginTop: 8,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: 'oklch(0.40 0.10 150)',
                  textDecoration: 'underline',
                }}
              >
                {copy.source}
                <ExternalLink size={13} aria-hidden="true" />
                <span className="sr-only">{copy.newTab}</span>
              </a>
            </div>
          );
        })}
      </div>
    </details>
  );
}
