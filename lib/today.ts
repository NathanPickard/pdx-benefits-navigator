/** en-CA writes dates as YYYY-MM-DD. */
const PORTLAND_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The date in Portland as YYYY-MM-DD, wherever the browser is. */
export function todayInPortland(now: Date = new Date()): string {
  return PORTLAND_DATE.format(now);
}
