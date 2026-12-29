# Coverage documents

PDFs a person takes away from the "keep your coverage" check: an exemption letter, a monthly hours log, and a "what to do next" page. Built in the browser. No server route, no storage, no logging.

## Call from a client component (on click)

```ts
import { downloadExemptionLetter, downloadHoursLog, downloadNextSteps } from '@/lib/coverage/documents';

const model = await downloadExemptionLetter(input); // saves exemption-letter-ohp.pdf; show model.notices
```

- `downloadExemptionLetter(input: ExemptionLetterInput)`, `downloadHoursLog(input: HoursLogInput)` (no `rows` gives the blank form), `downloadNextSteps(input: NextStepsInput)`: build, render, save. Each resolves with its `DocumentModel` and rejects if the PDF code or fonts cannot load.
- `downloadCoveragePacket(models, fileName?)`: several built documents in one file. `createCoveragePdf(models): Promise<Blob>` when you want the file itself (for example the Web Share API).
- `preloadCoverageDocuments()`: fetch the PDF code and fonts early, on hover or focus.
- Pure builders, safe in server components and node tests: `buildExemptionLetter(input, today?)`, `buildHoursLog(input)`, `buildNextSteps(input)`, `documentToText(model)`.

## Inputs (`types.ts`)

- `PersonDetails`: `name` (empty prints a blank line), optional `dateOfBirth`, `caseNumber`, `addressLines`, `phone`.
- `ExemptionLetterInput`: `person`, `program: 'ohp' | 'snap'`, `grounds: { label, citation?, proof? }[]` (empty prints write-in lines), optional `agency: { name, lines? }` and `date`.
- `HoursLogInput`: `person`, `month: { year, month }`, optional `programs`, `rows: { date, activity, where, hours, contact? }[]`, `schoolHours` (default `count`; SNAP does not count them), `requiredHours` (default 80), `monthlyPay`, `payTarget`.
- `NextStepsInput`: `steps: { text, detail?, by? }[]`, optional `person`, `contacts`, `dates`.

Dates are `YYYY-MM-DD` strings. Agency lines, citations, phone numbers and targets are inputs; nothing here knows the rules. Map the rules output onto these types in the UI.

## How it works

`build*` (pure, unit-tested in `lib/coverage/__tests__/documents.*.test.ts`) turns input into a `DocumentModel`: every word of the page as blocks, no layout. `pdf.ts` draws models with PDFKit and is only ever loaded by `import()`. Each document is measured first and switches to a tighter sizing when that saves a page. Text the embedded font cannot draw (not English, Spanish or Vietnamese letters) is left as a blank to fill in by hand and reported in `notices`.

React-PDF, used by the server packet, cannot run in the browser here: it lays out with WebAssembly and the site's CSP (`script-src` without `'wasm-unsafe-eval'`) blocks it. PDFKit was already installed as its dependency; it is now a direct dependency at the same version.

## Measured (production build, Chromium, real CSP headers)

- Lazy chunk: 619 KB (238 KB gzip), plus two fonts at 129 KB each (58 KB gzip each). Fetched on the first click only; nothing is added to the page bundle.
- Time to PDF: 160 to 240 ms on the first click (local server), 30 to 85 ms after; about 210 ms at 4x CPU slowdown.
- File size: 17 to 27 KB per document, 31 KB for a three-document packet. Text is selectable and searchable.
- Requests while generating: the chunk and fonts (same-origin GETs) on the first click, then none. No request carries input; storage and cookies are untouched.
- Not done: PDF accessibility tags, and a check on a real iPhone or Android phone.
