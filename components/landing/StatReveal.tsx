'use client';

import { useEffect } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { formatNumber } from '@/lib/estimate';

export function StatReveal({
  target,
  decimals = 1,
  prefix = '',
  suffix = '',
  duration = 2.5,
  className,
}: {
  target: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  // Starts at the target so the server-rendered page shows the real number.
  // With motion allowed, the effect below restarts the count from zero.
  const count = useMotionValue(target);
  const formatted = useTransform(count, (v) => {
    const num = decimals === 0 ? formatNumber(Math.round(v)) : v.toFixed(decimals);
    return `${prefix}${num}${suffix ? ` ${suffix}` : ''}`;
  });

  useEffect(() => {
    if (shouldReduceMotion) {
      // Skip animation — jump straight to final value
      count.set(target);
      return;
    }
    count.set(0);
    const controls = animate(count, target, { duration, ease: 'easeOut' });
    return controls.stop;
  }, [target, duration, count, shouldReduceMotion]);

  return <motion.span className={className}>{formatted}</motion.span>;
}
