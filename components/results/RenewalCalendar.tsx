'use client';

import { Calendar, Download } from 'lucide-react';

import {
  buildIcsCalendar,
  downloadIcsFile,
  nextRenewalDate,
  withRenewalCycle,
} from '@/lib/calendar';
import { formatEstimate } from '@/lib/estimate';
import type { Chrome, LanguageCode } from '@/lib/i18n';
import { countText } from '@/lib/chromeText';
import type { MatchResult, Program } from '@/types/program';

interface Entry {
  match: MatchResult;
  program: Program;
}

interface RenderableEntry extends Entry {
  renewalDate: Date;
}

const LOCALE: Record<LanguageCode, string> = {
  en: 'en-US',
  es: 'es-US',
  vi: 'vi-VN',
};

function startOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${d.getUTCMonth().toString().padStart(2, '0')}`;
}

function formatYear(d: Date): string {
  return String(d.getUTCFullYear());
}

function formatShortMonth(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d);
}

function formatShortDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function RenewalCalendar({
  entries,
  chrome,
  lang,
}: {
  entries: Entry[];
  chrome: Chrome;
  lang: LanguageCode;
}) {
  const renewable = withRenewalCycle(entries);
  if (renewable.length === 0) return null;

  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const upcoming: RenderableEntry[] = renewable
    .map((e) => ({ ...e, renewalDate: nextRenewalDate(e.program, today) }))
    .sort((a, b) => a.renewalDate.getTime() - b.renewalDate.getTime());

  const handleExport = () => {
    const ics = buildIcsCalendar(renewable);
    downloadIcsFile(ics);
  };

  const locale = LOCALE[lang];

  return (
    <section className="rc-card" style={{ padding: 'clamp(22px, 4vw, 28px)' }}>
      <header
        className="flex items-start justify-between mb-6 flex-wrap"
        style={{ gap: 12 }}
      >
        <div className="flex items-start" style={{ gap: 12 }}>
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'var(--moss-soft)',
              color: 'var(--moss-2)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Calendar size={18} strokeWidth={2} />
          </span>
          <div>
            <div className="eyebrow mb-1" style={{ color: 'var(--moss-2)' }}>
              {chrome.renewalCalendarTitle}
            </div>
            <h3
              className="font-display"
              style={{
                fontSize: '1.55rem',
                margin: 0,
                lineHeight: 1.1,
                fontWeight: 500,
                letterSpacing: '-0.018em',
              }}
            >
              {chrome.renewalCalendarSubtitle}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="rc-btn rc-btn-outline rc-btn-sm"
        >
          <Download size={13} /> {chrome.exportCalendar}
        </button>
      </header>

      <CalendarBucket entries={upcoming} locale={locale} chrome={chrome} />
    </section>
  );
}

function CalendarBucket({
  entries,
  locale,
  chrome,
}: {
  entries: RenderableEntry[];
  locale: string;
  chrome: Chrome;
}) {
  const groups = new Map<string, { date: Date; items: RenderableEntry[] }>();
  for (const e of entries) {
    const key = monthKey(e.renewalDate);
    let group = groups.get(key);
    if (!group) {
      group = { date: startOfMonth(e.renewalDate), items: [] };
      groups.set(key, group);
    }
    group.items.push(e);
  }
  const ordered = Array.from(groups.values()).sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );

  return (
    <div style={{ marginBottom: 20 }}>
      <div className="eyebrow mb-3">{chrome.renewalUpcoming}</div>
      <div className="rc-renewal-row">
        {ordered.map((group) => (
          <div key={monthKey(group.date)} style={{ display: 'contents' }}>
            <div>
              <div
                className="font-display tabular"
                style={{
                  fontSize: '1.7rem',
                  lineHeight: 1,
                  fontWeight: 500,
                  color: 'var(--rose)',
                }}
              >
                {formatShortMonth(group.date, locale)}
              </div>
              <div className="tag" style={{ marginTop: 4 }}>
                {formatYear(group.date)} ·{' '}
                {countText(
                  group.items.length,
                  chrome.countRenewalsSingular,
                  chrome.countRenewalsTemplate
                )}
              </div>
            </div>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {group.items.map(({ match, program, renewalDate }) => (
                <li
                  key={program.id}
                  className="rc-card-flat flex items-baseline justify-between"
                  style={{ padding: '12px 16px', fontSize: '0.92rem' }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{program.name}</div>
                    <div
                      className="rc-measure"
                      style={{
                        color: 'var(--ink-3)',
                        fontSize: '0.78rem',
                        marginTop: 2,
                      }}
                    >
                      {program.renewal_cycle} ·{' '}
                      {formatShortDate(renewalDate, locale)}
                    </div>
                  </div>
                  <div
                    className="tabular"
                    style={{ color: 'var(--moss-2)', fontWeight: 600 }}
                  >
                    {formatEstimate(match.estimated_annual_value, chrome.askTheProgram)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
