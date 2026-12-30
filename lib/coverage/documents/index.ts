/**
 * Take-away documents for the "keep your coverage" check: an exemption letter,
 * a monthly hours log and a "what to do next" page.
 *
 * Call the `download*` functions or `createCoveragePdf` from a client
 * component, in response to a click. The PDF is built in the browser. Nothing
 * is sent to a server, stored or logged. See README.md in this folder.
 */
import { downloadBlob } from '../../download';
import { buildExemptionLetter } from './exemptionLetter';
import { buildHoursLog } from './hoursLog';
import { buildNextSteps } from './nextSteps';
import type {
  DocumentModel,
  ExemptionLetterInput,
  HoursLogInput,
  NextStepsInput,
} from './types';

export { buildExemptionLetter } from './exemptionLetter';
export { buildHoursLog, ACTIVITY_LABEL, DEFAULT_REQUIRED_HOURS } from './hoursLog';
export { buildNextSteps } from './nextSteps';
export { DOCUMENT_FOOTER, documentToText } from './text';
export type * from './types';

export const PACKET_FILE_NAME = 'keep-your-coverage.pdf';

/**
 * Starts loading the PDF code and fonts early (on hover or focus) so the click
 * feels instant. Safe to call more than once; a failed load is retried by the
 * next download.
 */
export function preloadCoverageDocuments(): void {
  import('./pdf').then(
    (pdf) => pdf.preloadFonts(),
    () => undefined
  );
}

/**
 * One PDF with every given document, each starting on a new page. The PDF
 * code and its fonts are fetched on the first call, not with the page.
 */
export async function createCoveragePdf(models: DocumentModel[]): Promise<Blob> {
  const { renderCoveragePdf } = await import('./pdf');
  return renderCoveragePdf(models);
}

async function download(models: DocumentModel[], fileName: string): Promise<DocumentModel[]> {
  downloadBlob(await createCoveragePdf(models), fileName);
  return models;
}

/**
 * Builds the letter and saves it as a PDF. Resolves with the model so the
 * caller can show its `notices`. Rejects if the PDF code cannot be loaded.
 */
export async function downloadExemptionLetter(input: ExemptionLetterInput): Promise<DocumentModel> {
  const model = buildExemptionLetter(input);
  await download([model], model.fileName);
  return model;
}

/** Builds the hours log (pre-filled, or blank without rows) and saves it as a PDF. */
export async function downloadHoursLog(input: HoursLogInput): Promise<DocumentModel> {
  const model = buildHoursLog(input);
  await download([model], model.fileName);
  return model;
}

/** Builds the "what to do next" page and saves it as a PDF. */
export async function downloadNextSteps(input: NextStepsInput): Promise<DocumentModel> {
  const model = buildNextSteps(input);
  await download([model], model.fileName);
  return model;
}

/** Saves several built documents as one PDF, e.g. a letter with its hours log. */
export function downloadCoveragePacket(
  models: DocumentModel[],
  fileName: string = PACKET_FILE_NAME
): Promise<DocumentModel[]> {
  return download(models, fileName);
}
