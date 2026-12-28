'use client';

import { useEffect } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { fillTemplate } from '@/lib/chromeText';
import { formatNumber, formatUsd } from '@/lib/estimate';

export function MoneyCounter({
  value,
  duration = 2.2,
  className,
  low,
  high,
  rangeTemplate,
}: {
  value: number;
  duration?: number;
  className?: string;
  low?: number;
  high?: number;
  /** The likely range's wording, with `{low}` and `{high}` for the two bounds. */
  rangeTemplate: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const formatted = useTransform(count, (v) => formatNumber(Math.round(v)));

  useEffect(() => {
    if (shouldReduceMotion) {
      // Skip animation — jump straight to final value
      count.set(value);
      return;
    }
    const controls = animate(count, value, { duration, ease: 'easeOut' });
    return controls.stop;
  }, [value, duration, count, shouldReduceMotion]);

  const showBand = typeof low === 'number' && typeof high === 'number' && high > low;

  return (
    <div>
      <h1
        className={`font-display tabular ${className ?? ''}`}
        style={{
          fontSize: 'clamp(4rem, 10vw, 8.5rem)',
          lineHeight: 0.95,
          margin: 0,
          color: 'var(--ink)',
          letterSpacing: '-0.025em',
          fontWeight: 500,
        }}
      >
        <span style={{ color: 'var(--rose)' }}>$</span>
        <motion.span>{formatted}</motion.span>
      </h1>
      {showBand && (
        <p
          style={{
            marginTop: 8,
            fontSize: '0.88rem',
            color: 'var(--ink-3)',
            letterSpacing: '0.01em',
          }}
        >
          {fillTemplate(rangeTemplate, {
            low: formatUsd(low as number),
            high: formatUsd(high as number),
          })}
        </p>
      )}
    </div>
  );
}
