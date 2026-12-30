'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, RotateCw } from 'lucide-react';

import { RoseStamp } from '@/components/brand/RoseStamp';
import { COVERAGE_COPY } from '@/components/coverage/copy';
import { PROGRAMS, PROGRAM_BY_ID } from '@/lib/programs';
import { useApiKey } from '@/lib/userKey';
import type { ErrorRecovery, LoadingProgress } from '@/app/results/useAnalysisLoader';

/* ─────────────────────── Loading ─────────────────────── */

/** Progress is read out once per this many programs, not once per program. */
const ANNOUNCE_EVERY = 5;

export function LoadingView({ progress }: { progress: LoadingProgress }) {
  const total = PROGRAMS.length;
  const count = progress.evaluated.length;
  const latestId = progress.evaluated[count - 1];
  const latestProgram = latestId ? PROGRAM_BY_ID.get(latestId) : undefined;
  const pct = (count / total) * 100;
  const announcedCount = Math.floor(count / ANNOUNCE_EVERY) * ANNOUNCE_EVERY;

  return (
    <main
      className="rc-container"
      style={{ maxWidth: 760, paddingTop: 80, paddingBottom: 80 }}
    >
      <div className="text-center">
        <div className="flex items-center justify-center mb-5" style={{ gap: 8 }}>
          <RoseStamp size={56} />
        </div>
        <div className="eyebrow mb-3" style={{ color: 'var(--moss-2)' }}>
          Just a moment
        </div>
        <h1
          className="font-display"
          style={{
            fontSize: '2.3rem',
            lineHeight: 1.1,
            margin: '0 0 10px',
            fontWeight: 500,
            letterSpacing: '-0.02em',
          }}
        >
          Checking every program for you…
        </h1>
        <p style={{ color: 'var(--ink-2)', margin: '0 0 32px', fontSize: '1rem' }}>
          Reading 2026 poverty tables, Oregon statutes, and Portland city code.
        </p>

        <div className="rc-card" style={{ padding: 28, textAlign: 'left' }}>
          <div
            className="flex items-center justify-between mb-3 flex-wrap"
            style={{ gap: 12 }}
          >
            <div style={{ fontSize: '0.94rem' }}>
              <span style={{ color: 'var(--ink-3)' }}>Currently checking — </span>
              <strong style={{ color: 'var(--moss-2)' }}>
                {latestProgram?.name ?? 'Loading…'}
              </strong>
            </div>
            <div className="tag tabular">
              {count} / {total}
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Programs checked"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={count}
            style={{
              height: 8,
              borderRadius: 999,
              background: 'var(--paper-2)',
              overflow: 'hidden',
              border: '1px solid var(--rule)',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: 'var(--rose)',
                transition: 'width 0.3s ease-out',
                borderRadius: 999,
              }}
            />
          </div>
          {/* Always mounted, so screen readers pick up each change to its text. */}
          <p role="status" className="sr-only">
            {announcedCount > 0 ? `Checked ${announcedCount} of ${total} programs` : ''}
          </p>

          <div
            className="flex flex-wrap gap-1.5 mt-5"
            style={{ minHeight: 60, gap: 6 }}
          >
            {progress.evaluated.slice(-20).map((id) => {
              const p = PROGRAM_BY_ID.get(id);
              return (
                <span
                  key={id}
                  className="pill pill-moss tabular"
                  style={{ fontSize: '0.72rem' }}
                >
                  ✓ {p?.short_name ?? id}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}

/* ─────────────────────── Needs-key view ─────────────────────── */

export function NeedsKeyView() {
  const { setKeyDialogOpen } = useApiKey();
  return (
    <main
      className="rc-container"
      style={{
        maxWidth: 620,
        paddingTop: 80,
        paddingBottom: 80,
        textAlign: 'center',
      }}
    >
      <div className="flex items-center justify-center mb-5">
        <span
          style={{
            width: 56,
            height: 56,
            borderRadius: 999,
            background: 'var(--rose-soft)',
            color: 'var(--rose)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <KeyRound size={22} />
        </span>
      </div>
      <div className="eyebrow mb-3" style={{ color: 'var(--moss-2)' }}>
        Bring your own key
      </div>
      <h1
        className="font-display"
        style={{
          fontSize: '2rem',
          lineHeight: 1.1,
          margin: '0 0 12px',
          fontWeight: 500,
          letterSpacing: '-0.02em',
        }}
      >
        We need your Anthropic API key
      </h1>
      <p
        style={{
          color: 'var(--ink-2)',
          margin: '0 0 24px',
          fontSize: '1rem',
          lineHeight: 1.55,
        }}
      >
        Personalized results call Claude directly from your browser using your
        own key — it&rsquo;s never sent to our server. Add your key and your
        results will appear here.
      </p>
      <div
        className="flex items-center justify-center flex-wrap"
        style={{ gap: 10 }}
      >
        <button
          type="button"
          className="rc-btn rc-btn-rose"
          onClick={() => setKeyDialogOpen(true)}
        >
          <KeyRound size={14} /> Add your API key
        </button>
        <Link href="/demo/maria" className="rc-btn rc-btn-outline">
          Try a demo with no key
        </Link>
        <Link href="/" className="rc-btn rc-btn-ghost">
          <ArrowLeft size={14} /> Back to home
        </Link>
      </div>
      <p style={{ margin: '28px 0 0', color: 'var(--ink-2)', fontSize: '0.95rem', lineHeight: 1.6 }}>
        {COVERAGE_COPY.entry.needsKey}{' '}
        <Link
          href={COVERAGE_COPY.path}
          style={{ color: 'oklch(0.40 0.10 150)', fontWeight: 600, textDecoration: 'underline' }}
        >
          {COVERAGE_COPY.entry.link}
        </Link>
      </p>
    </main>
  );
}

/* ─────────────────────── Error view ─────────────────────── */

interface ErrorViewProps {
  message: string;
  /** Picks the controls: only errors that may clear up offer Try again. */
  recovery: ErrorRecovery;
  /** Runs the analysis again. */
  onRetry: () => void;
}

export function ErrorView({ message, recovery, onRetry }: ErrorViewProps) {
  // The error replaces the loading view, so move focus to its heading: that
  // announces it and puts the recovery controls next in the tab order.
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main
      className="rc-container flex flex-col items-center justify-center"
      style={{ paddingTop: 120, paddingBottom: 120, textAlign: 'center' }}
    >
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display"
        style={{ fontSize: '2rem', margin: 0, fontWeight: 500 }}
      >
        {recovery === 'back-to-demos'
          ? "We couldn't load this demo"
          : "We couldn't finish your analysis"}
      </h1>
      <p style={{ margin: '12px 0 24px', color: 'var(--ink-2)', maxWidth: 460 }}>{message}</p>
      <div className="flex items-center justify-center flex-wrap" style={{ gap: 10 }}>
        <ErrorActions recovery={recovery} onRetry={onRetry} />
      </div>
    </main>
  );
}

/**
 * The error screen's controls. A rejected key gets no Try again: saving a new
 * key in the header starts the analysis again, and the message says so.
 */
function ErrorActions({ recovery, onRetry }: Omit<ErrorViewProps, 'message'>) {
  if (recovery === 'back-to-demos') {
    return (
      <Link href="/demo" className="rc-btn rc-btn-outline">
        <ArrowLeft size={14} /> Back to demos
      </Link>
    );
  }

  // Edit my answers is the main control only when the answers are the one
  // thing left to change.
  const editVariant = recovery === 'edit-answers' ? 'rc-btn-rose' : 'rc-btn-outline';
  return (
    <>
      <Link href="/intake" className={`rc-btn ${editVariant}`}>
        <ArrowLeft size={14} /> Edit my answers
      </Link>
      {recovery === 'retry' && (
        <button type="button" className="rc-btn rc-btn-rose" onClick={onRetry}>
          <RotateCw size={14} /> Try again
        </button>
      )}
    </>
  );
}
