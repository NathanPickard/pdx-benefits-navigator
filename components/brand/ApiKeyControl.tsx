'use client';

import { useId, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Check, ExternalLink, KeyRound, X } from 'lucide-react';

import { looksLikeAnthropicKey, useApiKey } from '@/lib/userKey';

/**
 * Combined AppBar key indicator + modal. The indicator is a small pill that
 * shows "Key set" (filled green dot) or "No key" (hollow gray ring). Clicking
 * it opens the modal. The open state lives in the key context so other parts
 * of the page, such as the results key prompt, can open the same modal.
 */
export function ApiKeyControl() {
  const { apiKey, setKey, clearKey, keyDialogOpen: open, setKeyDialogOpen: setOpen } = useApiKey();
  const hasKey = Boolean(apiKey);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center"
        style={{
          gap: 6,
          padding: '5px 10px',
          borderRadius: 999,
          border: '1px solid var(--rule-3)',
          background: 'var(--paper-2)',
          color: 'var(--ink-2)',
          fontSize: '0.74rem',
          fontWeight: 600,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
        // The label text is hidden on phones, so the name carries the state.
        aria-label={hasKey ? 'API key settings, key set' : 'API key settings, no key'}
      >
        {/* Filled when a key is set and hollow when not, so the state does
            not rest on color alone. */}
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            boxSizing: 'border-box',
            border: `1.5px solid ${hasKey ? 'var(--moss)' : 'var(--ink-3)'}`,
            background: hasKey ? 'var(--moss)' : 'transparent',
            flexShrink: 0,
          }}
        />
        <KeyRound size={12} />
        <span className="rc-hide-sm">
          {hasKey ? 'Key set' : 'No key'}
        </span>
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'oklch(0.25 0.03 230 / 0.45)',
              backdropFilter: 'blur(4px)',
            }}
          />
          <ApiKeyPopup
            currentKey={apiKey}
            onSave={(k) => {
              setKey(k);
              setOpen(false);
            }}
            onClear={() => {
              clearKey();
              setOpen(false);
            }}
          />
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

/**
 * The popup unmounts with the portal when the dialog closes, so the draft key
 * and validation error reset on every open. Base UI handles the focus trap,
 * Escape, outside clicks, scroll lock and returning focus to the trigger.
 */
function ApiKeyPopup({
  currentKey,
  onSave,
  onClear,
}: {
  currentKey: string | null;
  onSave: (key: string) => void;
  onClear: () => void;
}) {
  const [value, setValue] = useState(currentKey ?? '');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  // Focus goes back to the field, which reads out the error that describes it.
  const reject = (message: string) => {
    setError(message);
    inputRef.current?.focus();
  };

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      reject('Paste your Anthropic API key.');
      return;
    }
    if (!looksLikeAnthropicKey(trimmed)) {
      reject("That doesn't look like an Anthropic key — should start with sk-ant-…");
      return;
    }
    setError(null);
    onSave(trimmed);
  };

  return (
    <Dialog.Popup
      initialFocus={inputRef}
      className="rc-card rc-enter"
      style={{
        position: 'fixed',
        inset: 0,
        margin: 'auto',
        zIndex: 100,
        width: 'calc(100% - 32px)',
        maxWidth: 500,
        height: 'fit-content',
        maxHeight: 'calc(100vh - 32px)',
        overflowY: 'auto',
        padding: 'clamp(20px, 4vw, 28px)',
      }}
    >
      <Dialog.Close
        aria-label="Close"
        style={{
          position: 'absolute',
          top: 14,
          right: 14,
          background: 'transparent',
          border: 0,
          cursor: 'pointer',
          color: 'var(--ink-3)',
          padding: 4,
          borderRadius: 8,
        }}
      >
        <X size={18} />
      </Dialog.Close>

      <div className="eyebrow mb-2" style={{ color: 'var(--moss-2)' }}>
        Bring your own key
      </div>
      <Dialog.Title
        className="font-display"
        style={{
          fontSize: '1.5rem',
          lineHeight: 1.15,
          margin: '0 0 10px',
          fontWeight: 500,
          letterSpacing: '-0.018em',
        }}
      >
        Your Anthropic API key
      </Dialog.Title>
      <p
        style={{
          margin: '0 0 18px',
          fontSize: '0.92rem',
          lineHeight: 1.55,
          color: 'var(--ink-2)',
        }}
      >
        Personalized results call Claude directly from your browser using your
        own key. It&rsquo;s stored only in this browser&rsquo;s local storage —
        never sent to our server.
      </p>

      <label
        htmlFor="apikey-input"
        style={{
          display: 'block',
          fontSize: '0.86rem',
          fontWeight: 600,
          marginBottom: 6,
          color: 'var(--ink)',
        }}
      >
        API key
      </label>
      <input
        id="apikey-input"
        type="password"
        autoComplete="off"
        spellCheck={false}
        ref={inputRef}
        className="rc-input tabular"
        placeholder="sk-ant-…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (error) setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        style={{ fontFamily: 'var(--font-sans)' }}
      />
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

      <p style={{ marginTop: 14, fontSize: '0.82rem', color: 'var(--ink-3)', lineHeight: 1.55 }}>
        Don&rsquo;t have one?{' '}
        <a
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: 'var(--moss-2)',
            fontWeight: 600,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          Get one from console.anthropic.com
          <ExternalLink size={11} />
        </a>
      </p>

      <div
        className="flex items-center justify-between flex-wrap mt-6"
        style={{ gap: 10, marginTop: 24 }}
      >
        {currentKey ? (
          <button
            type="button"
            onClick={onClear}
            className="rc-btn rc-btn-ghost rc-btn-sm"
            style={{ color: 'var(--ink-3)' }}
          >
            Remove key
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center" style={{ gap: 8 }}>
          <Dialog.Close className="rc-btn rc-btn-outline rc-btn-sm">
            Cancel
          </Dialog.Close>
          <button type="button" onClick={submit} className="rc-btn rc-btn-rose rc-btn-sm">
            <Check size={13} /> Save key
          </button>
        </div>
      </div>
    </Dialog.Popup>
  );
}
