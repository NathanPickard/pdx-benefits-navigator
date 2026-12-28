const PLURAL_RULES = new Intl.PluralRules('en-US');

/** The count with the English noun form that fits it: "1 person", "3 people". */
export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${PLURAL_RULES.select(count) === 'one' ? singular : plural}`;
}
