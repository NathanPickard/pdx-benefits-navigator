/** A phone number inside free text: digits with the usual separators between them. */
const PHONE_PATTERN = /\d[\d\s().-]*\d/;

/**
 * A `tel:` link for the first phone number in `text`, or null when there is
 * none. Program phone fields are free text ("503-378-4988 or 800-356-4222",
 * "1-800-453-5511, option 1"), so only the first number is dialed.
 */
export function telHref(text: string): string | null {
  const match = text.match(PHONE_PATTERN);
  if (!match) return null;
  return `tel:${match[0].replace(/\D/g, '')}`;
}
