'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

import { MARQUEE_ITEMS } from '@/lib/hiddenGemHighlights';

/**
 * The scrolling strip of hidden-gem programs under the landing hero. It moves
 * for as long as the page is open, so it has a pause button. With reduced
 * motion the stylesheet stops it, hides the second copy and wraps the first,
 * so every program is on screen once.
 */
export function ProgramMarquee() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div className="rc-marquee" data-print="hide">
      {/* The programs scroll inside this box, which ends where the pause
          button starts, so the button never covers one. */}
      <div className="rc-marquee-clip">
        <div className="rc-marquee-track" data-paused={isPaused ? 'true' : 'false'}>
          <MarqueeList label="Example hidden-gem programs" />
          {/* The second copy only makes the loop seamless, so it is hidden
              from assistive technology. */}
          <MarqueeList isCopy />
        </div>
      </div>
      <button
        type="button"
        className="rc-marquee-pause"
        aria-label="Pause the scrolling program list"
        aria-pressed={isPaused}
        onClick={() => setIsPaused((paused) => !paused)}
      >
        {isPaused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </div>
  );
}

function MarqueeList({ label, isCopy = false }: { label?: string; isCopy?: boolean }) {
  return (
    // role="list" keeps the list semantics that `list-style: none` removes in Safari.
    <ul
      role="list"
      aria-label={label}
      aria-hidden={isCopy ? true : undefined}
      className={isCopy ? 'rc-marquee-list rc-marquee-copy' : 'rc-marquee-list'}
    >
      {MARQUEE_ITEMS.map(({ name, value }) => (
        <li key={name} className="rc-marquee-item">
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: 'var(--rose)',
              flexShrink: 0,
            }}
          />
          <span className="font-display" style={{ fontSize: '1.25rem', fontWeight: 500 }}>
            {name}
          </span>
          <span
            className="tabular"
            style={{
              color: 'var(--moss-2)',
              fontWeight: 600,
              fontSize: '0.95rem',
              // The name may wrap when the list is static; the amount stays whole.
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {value}
          </span>
        </li>
      ))}
    </ul>
  );
}
