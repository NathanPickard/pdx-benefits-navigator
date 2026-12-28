import { useId, type CSSProperties, type ReactNode, type Ref } from 'react';

/* ─────────────────────── Atoms ─────────────────────── */

interface StepHeadingProps {
  title: string;
  sub?: string;
  /** Makes the heading focusable from code, so a step change can move focus to it. */
  headingRef?: Ref<HTMLHeadingElement>;
}

export function StepHeading({ title, sub, headingRef }: StepHeadingProps) {
  return (
    <div style={{ marginBottom: 28 }}>
      <h2
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="font-display"
        style={{
          fontSize: '2rem',
          lineHeight: 1.1,
          margin: '0 0 8px',
          fontWeight: 500,
          letterSpacing: '-0.02em',
        }}
      >
        {title}
      </h2>
      {sub && (
        <p style={{ color: 'var(--ink-2)', margin: 0, fontSize: '1rem', lineHeight: 1.5 }}>
          {sub}
        </p>
      )}
    </div>
  );
}

const FIELD_LABEL_STYLE: CSSProperties = {
  fontWeight: 600,
  fontSize: '0.95rem',
  color: 'var(--ink)',
  marginBottom: 8,
};

export function Field({
  label,
  htmlFor,
  hint,
  error,
  errorId,
  children,
}: {
  label: string;
  /**
   * Id of the field's single input, which the label then names. Leave it out
   * for a field made of several controls (choices, a stepper, a set of
   * inputs): the label names the whole group instead.
   */
  htmlFor?: string;
  hint?: string;
  error?: string;
  /** Id for the error text, so the field's input can point aria-describedby at it. */
  errorId?: string;
  children: ReactNode;
}) {
  const groupLabelId = useId();
  const isGroup = htmlFor === undefined;
  return (
    <div
      role={isGroup ? 'group' : undefined}
      aria-labelledby={isGroup ? groupLabelId : undefined}
      style={{ marginBottom: 24 }}
    >
      {isGroup ? (
        <div id={groupLabelId} style={FIELD_LABEL_STYLE}>
          {label}
        </div>
      ) : (
        <label htmlFor={htmlFor} className="block" style={FIELD_LABEL_STYLE}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && (
        <p
          style={{
            marginTop: 6,
            color: 'var(--ink-3)',
            fontSize: '0.82rem',
            lineHeight: 1.5,
          }}
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          style={{
            marginTop: 6,
            color: 'var(--danger)',
            fontSize: '0.82rem',
          }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function Choices<T extends string>({
  value,
  onChange,
  options,
  columns = 2,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[];
  columns?: 2 | 3 | 4;
}) {
  // mobile: 2 cols max; desktop: requested column count
  const gridClass =
    columns === 4
      ? 'grid grid-cols-2 sm:grid-cols-4 gap-2.5'
      : columns === 3
        ? 'grid grid-cols-2 sm:grid-cols-3 gap-2.5'
        : 'grid grid-cols-2 gap-2.5';
  return (
    <div className={gridClass}>
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={selected}
            className={`rc-choice ${selected ? 'selected' : ''}`}
          >
            <span style={{ fontWeight: 500 }}>{opt.label}</span>
            {opt.hint && <span className="hint">{opt.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function YesNo({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Choices<'yes' | 'no'>
      value={value ? 'yes' : 'no'}
      onChange={(v) => onChange(v === 'yes')}
      options={[
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' },
      ]}
    />
  );
}

export function NumStepper({
  value,
  onChange,
  decrementLabel,
  incrementLabel,
  min = 0,
  max = 12,
  invalid = false,
  errorId,
}: {
  value: number;
  onChange: (n: number) => void;
  /** Accessible name of the minus button, such as "Remove a child". */
  decrementLabel: string;
  /** Accessible name of the plus button, such as "Add a child". */
  incrementLabel: string;
  min?: number;
  max?: number;
  /** Marks the plus button as the control that fixes the error, so a failed Next focuses it. */
  invalid?: boolean;
  /** Id of the field's error text, read out as the plus button's description. */
  errorId?: string;
}) {
  const btn: CSSProperties = {
    width: 44,
    height: 44,
    padding: 0,
    justifyContent: 'center',
    borderRadius: 999,
    fontSize: '1.2rem',
    fontWeight: 500,
  };
  return (
    <div className="flex items-center" style={{ gap: 12 }}>
      <button
        type="button"
        className="rc-btn rc-btn-outline rc-btn-sm"
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label={decrementLabel}
        style={btn}
      >
        <span aria-hidden="true">−</span>
      </button>
      {/* An <output> is a polite live region, so each new count is read out. */}
      <output
        className="tabular font-display flex-1 text-center"
        style={{
          display: 'block',
          fontSize: '1.9rem',
          padding: '0.5rem 1rem',
          border: '1px solid var(--rule-2)',
          borderRadius: 14,
          background: 'var(--card-rose)',
          fontWeight: 500,
        }}
      >
        {value}
      </output>
      <button
        type="button"
        className="rc-btn rc-btn-outline rc-btn-sm"
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label={incrementLabel}
        // Buttons do not support aria-invalid, so the state is a data attribute.
        data-invalid={invalid ? 'true' : undefined}
        aria-describedby={invalid ? errorId : undefined}
        style={btn}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
