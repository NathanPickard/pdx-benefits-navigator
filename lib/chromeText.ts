/**
 * Helpers for the `{placeholder}` templates in the Chrome bundle. A whole
 * sentence stays one translatable string, so a translation can reorder it.
 */

const PLACEHOLDER = /\{(\w+)\}/g;

/** Fills each `{name}` in `template`; a name with no value is left as written. */
export function fillTemplate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(PLACEHOLDER, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder
  );
}

/**
 * A count with its noun, from a bundle's singular string and `{count}`
 * template: "1 program", "21 programs".
 */
export function countText(count: number, singular: string, template: string): string {
  return count === 1 ? singular : fillTemplate(template, { count });
}

function placeholderNames(template: string): string {
  return [...template.matchAll(PLACEHOLDER)]
    .map((match) => match[1])
    .sort()
    .join(',');
}

/**
 * The English bundle with each translated string laid over it. A translation
 * is kept only if it is a string with the same placeholders as the English
 * one: a renamed `{name}` would otherwise drop its value from the page.
 */
export function mergeTranslatedChrome<T extends object>(english: T, translated: object): T {
  const candidates = translated as Record<string, unknown>;
  const entries = Object.entries(english).map(([key, englishText]) => {
    const candidate = candidates[key];
    const isUsable =
      typeof candidate === 'string' &&
      placeholderNames(candidate) === placeholderNames(String(englishText));
    return [key, isUsable ? candidate : englishText];
  });
  return Object.fromEntries(entries) as T;
}

export interface TemplateSegment {
  /** `text` is shown as written; `slot` names a value the caller renders. */
  kind: 'text' | 'slot';
  value: string;
}

/**
 * Splits `template` into its text and its `{name}` slots, in order, so a
 * caller can render a slot as an element (bold text, say) and not only a string.
 */
export function templateSegments(template: string): TemplateSegment[] {
  return template
    .split(PLACEHOLDER)
    .map((value, index): TemplateSegment => ({ kind: index % 2 === 0 ? 'text' : 'slot', value }))
    .filter((segment) => segment.value !== '');
}
