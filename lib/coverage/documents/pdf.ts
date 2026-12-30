/**
 * PDF rendering for the coverage documents. This is the only file that imports
 * the PDF library; load it with `import()` (see `index.ts`) so the library
 * stays out of every page bundle until a person asks for a document.
 *
 * Runs in the browser. The PDF is built in memory: no request carries the
 * person's details. The only requests are for this code and its two font files.
 *
 * It draws with PDFKit directly, not with React-PDF: React-PDF lays out in the
 * browser with WebAssembly, which the site's Content-Security-Policy blocks.
 */
import { PDFDocument } from 'pdfkit';
import type { PageOptions } from 'pdfkit';
import type { Block, DocumentModel, Field, ListItem, TableColumn } from './types';

export interface DocumentFonts {
  regular: Uint8Array;
  bold: Uint8Array;
}

const C = {
  ink: '#111111',
  soft: '#4b4b4b',
  rule: '#8a8a8a',
  hair: '#bdbdbd',
  shade: '#efefef',
} as const;

/** US Letter, in points. */
const PAGE = { width: 612, height: 792, side: 46 } as const;
const FOOTER_TEXT = 8;
const FOOTER_LEADING = 1.4;
/** Footer rule, padding and one line of text. */
const FOOTER_HEIGHT = 5.6 + FOOTER_TEXT * FOOTER_LEADING;
const COLUMN_GAP = 16;
const LIST_INDENT = 18;
const CELL_PADDING = 4;

/**
 * Two sizings of the same layout. Every document is measured `normal` first;
 * one that runs past a single page is measured again `tight`, and tight is
 * used where it saves a page. A full letter or a 31-day log then still prints
 * on one sheet.
 */
const SIZING = {
  normal: {
    top: 40,
    bottom: 60,
    footerBottom: 22,
    text: 10.5,
    logText: 9.5,
    leading: 1.4,
    gap: 9,
    itemGap: 5,
    title: 18,
    signLine: 24,
    forceCompactTable: false,
  },
  tight: {
    top: 30,
    bottom: 48,
    footerBottom: 16,
    text: 9.6,
    logText: 9,
    leading: 1.3,
    gap: 5.5,
    itemGap: 3,
    title: 15,
    signLine: 19,
    forceCompactTable: true,
  },
} as const;

type Sizing = (typeof SIZING)[keyof typeof SIZING];

/** Row heights and text size for the two table densities. */
const TABLE = {
  roomy: { minHeight: 21, fontSize: 9, paddingVertical: 2 },
  compact: { minHeight: 13.2, fontSize: 8, paddingVertical: 1 },
} as const;

interface Frame {
  x: number;
  width: number;
}

interface Run {
  text: string;
  bold?: boolean;
  soft?: boolean;
}

interface TextStyle {
  size: number;
  leading: number;
  align?: 'left' | 'right';
  characterSpacing?: number;
}

function pageOptions(size: Sizing): PageOptions {
  return {
    size: 'LETTER',
    margins: { top: size.top, bottom: size.bottom, left: PAGE.side, right: PAGE.side },
  };
}

/**
 * Lays one document out on `doc`, top to bottom. With `dry` it only measures:
 * nothing is drawn and no page is added, but `pages` counts the pages the
 * document would take. Dry text heights assume bold, so they never come out
 * shorter than the drawn text.
 */
class Painter {
  y: number;
  pages = 1;
  private readonly body: number;
  private readonly top: number;
  private readonly bottom: number;
  private measuring = 0;

  constructor(
    private readonly doc: PDFDocument,
    private readonly model: DocumentModel,
    private readonly size: Sizing,
    private dry: boolean
  ) {
    this.body = model.kind === 'hours-log' ? size.logText : size.text;
    this.top = size.top;
    this.bottom = PAGE.height - size.bottom;
    this.y = this.top;
  }

  paint(): number {
    this.blocks(this.model.blocks, { x: PAGE.side, width: PAGE.width - 2 * PAGE.side });
    return this.pages;
  }

  // ──── flow ────

  /** Starts a new page when `height` does not fit below the cursor. */
  private ensure(height: number): boolean {
    if (this.measuring > 0) return false;
    if (this.y + height <= this.bottom || this.y <= this.top + 0.5) return false;
    if (!this.dry) this.doc.addPage(pageOptions(this.size));
    this.pages += 1;
    this.y = this.top;
    return true;
  }

  private measure(draw: () => void): number {
    const { y, dry } = this;
    this.dry = true;
    this.measuring += 1;
    draw();
    const height = this.y - y;
    this.measuring -= 1;
    this.dry = dry;
    this.y = y;
    return height;
  }

  /** Draws something that must not be split across pages. */
  private keep(draw: () => void): boolean {
    const added = this.ensure(this.measure(draw));
    draw();
    return added;
  }

  // ──── drawing ────

  private font(bold: boolean, size: number): void {
    this.doc.font(bold ? 'bold' : 'regular').fontSize(size);
  }

  private lineGap(style: TextStyle): number {
    return style.size * style.leading - this.doc.currentLineHeight(true);
  }

  /** One wrapping paragraph of mixed runs at the cursor. Moves the cursor below it. */
  private runs(runs: Run[], frame: Frame, style: TextStyle): void {
    const parts = runs.filter((run) => run.text);
    if (parts.length === 0) return;
    if (this.dry) {
      this.font(parts.some((run) => run.bold), style.size);
      this.y += this.doc.heightOfString(parts.map((run) => run.text).join(''), {
        width: frame.width,
        lineGap: this.lineGap(style),
        characterSpacing: style.characterSpacing,
      });
      return;
    }
    parts.forEach((run, i) => {
      this.font(Boolean(run.bold), style.size);
      this.doc.fillColor(run.soft ? C.soft : C.ink);
      const options = {
        width: frame.width,
        align: style.align,
        lineGap: this.lineGap(style),
        characterSpacing: style.characterSpacing,
        continued: i < parts.length - 1,
      };
      if (i === 0) this.doc.text(run.text, frame.x, this.y, options);
      else this.doc.text(run.text, options);
    });
    this.y = this.doc.y;
  }

  private text(text: string, frame: Frame, style: Partial<TextStyle> & Omit<Run, 'text'> = {}): void {
    const { bold, soft, ...rest } = style;
    this.runs([{ text, bold, soft }], frame, { size: this.body, leading: this.size.leading, ...rest });
  }

  private rule(x1: number, x2: number, y: number, color: string, width = 0.8): void {
    if (this.dry) return;
    this.doc.lineWidth(width).strokeColor(color).moveTo(x1, y).lineTo(x2, y).stroke();
  }

  private widthOf(text: string, bold: boolean, size: number): number {
    this.font(bold, size);
    return this.doc.widthOfString(text);
  }

  // ──── blocks ────

  private blocks(blocks: Block[], frame: Frame): void {
    for (const block of blocks) this.block(block, frame);
  }

  private block(block: Block, frame: Frame): void {
    const { size } = this;
    switch (block.type) {
      case 'title':
        this.keep(() => {
          this.text(block.text, frame, { size: size.title, leading: 1.2, bold: true });
          if (block.sub) {
            this.y += 2;
            this.text(block.sub, frame, { size: 10, soft: true });
          }
        });
        this.y += size.gap;
        return;
      case 'columns':
        this.keep(() => {
          const width = (frame.width - COLUMN_GAP) / 2;
          const start = this.y;
          this.blocks(block.left, { x: frame.x, width });
          const leftEnd = this.y;
          this.y = start;
          this.blocks(block.right, { x: frame.x + width + COLUMN_GAP, width });
          this.y = Math.max(leftEnd, this.y);
        });
        return;
      case 'lines':
        this.keep(() => {
          if (block.label) {
            this.text(block.label.toUpperCase(), frame, { size: 8, soft: true, characterSpacing: 0.8 });
          }
          block.lines.forEach((text, i) => this.text(text, frame, { bold: i === 0 }));
        });
        this.y += size.gap;
        return;
      case 'fields': {
        const fieldGap = size.itemGap - 2;
        for (const field of block.fields) {
          this.keep(() => this.field(field, frame));
          this.y += fieldGap;
        }
        this.y += size.gap - fieldGap;
        return;
      }
      case 'heading':
        // Keep a heading with the start of what it introduces.
        this.ensure(this.measure(() => this.text(block.text, frame, { bold: true })) + 40);
        this.y += 2;
        this.text(block.text, frame, { bold: true });
        this.y += size.itemGap - 1;
        return;
      case 'paragraph':
        this.keep(() => this.text(block.text, frame, { bold: block.strong }));
        this.y += size.gap;
        return;
      case 'list':
        block.items.forEach((item, i) => {
          this.keep(() => this.listItem(block.marker, item, i, frame));
          this.y += size.itemGap;
        });
        this.y += size.gap - size.itemGap;
        return;
      case 'writeIn':
        for (let i = 0; i < block.lines; i += 1) {
          this.ensure(22);
          this.y += 22;
          this.rule(frame.x, frame.x + frame.width, this.y, C.rule);
        }
        this.y += size.gap;
        return;
      case 'table':
        this.table(block, frame);
        this.y += size.gap;
        return;
      case 'note':
        this.keep(() => {
          const inner = { x: frame.x + 8, width: frame.width - 16 };
          const height = this.measure(() => this.text(block.text, inner, { size: 8.5 })) + 10;
          if (!this.dry) this.doc.rect(frame.x, this.y, frame.width, height).fillColor(C.shade).fill();
          const start = this.y;
          this.y += 5;
          this.text(block.text, inner, { size: 8.5, soft: true });
          this.y = start + height;
        });
        this.y += size.gap;
        return;
      case 'signature':
        this.keep(() => this.signature(block.printedName, frame));
        this.y += size.gap;
        return;
    }
  }

  private field(field: Field, frame: Frame): void {
    if (field.value) {
      this.runs(
        [
          { text: `${field.label}: `, soft: true },
          { text: field.value, bold: true },
          { text: field.after ? ` ${field.after}` : '' },
        ],
        frame,
        { size: this.body, leading: this.size.leading }
      );
      return;
    }
    // A blank to fill in by hand: label, a ruled line, then any trailing text.
    const label = `${field.label}:`;
    const labelWidth = this.widthOf(label, false, this.body);
    const afterWidth = field.after ? this.widthOf(field.after, false, this.body) + 5 : 0;
    const lineWidth = Math.max(40, Math.min(150, frame.width - labelWidth - 5 - afterWidth));
    const height = Math.max(this.body * this.size.leading, 15);
    const start = this.y;
    this.y = start + height - this.body * this.size.leading;
    this.text(label, frame, { soft: true });
    const lineStart = frame.x + labelWidth + 5;
    this.rule(lineStart, lineStart + lineWidth, start + height - 1.5, C.rule);
    if (field.after) {
      this.y = start + height - this.body * this.size.leading;
      this.text(field.after, { x: lineStart + lineWidth + 5, width: afterWidth });
    }
    this.y = start + height;
  }

  private listItem(marker: 'number' | 'check' | 'bullet', item: ListItem, index: number, frame: Frame): void {
    const start = this.y;
    if (marker === 'check') {
      if (!this.dry) {
        this.doc.lineWidth(0.8).strokeColor(C.ink).rect(frame.x + 0.4, start + 2.5, 9, 9).stroke();
      }
    } else {
      this.text(marker === 'number' ? `${index + 1}.` : '\u2022', { x: frame.x, width: LIST_INDENT });
      this.y = start;
    }
    const body = { x: frame.x + LIST_INDENT, width: frame.width - LIST_INDENT };
    this.text(item.text, body);
    for (const note of item.notes ?? []) this.text(note, body, { size: 8.5, soft: true });
  }

  private signature(printedName: string, frame: Frame): void {
    const { size } = this;
    const lineHeight = this.body * size.leading;
    const start = this.y + size.gap - 3;
    const baseline = start + size.signLine;
    const dateX = frame.x + frame.width * 0.66;
    this.y = baseline - lineHeight + 2;
    this.text('Signature', frame);
    this.y = baseline - lineHeight + 2;
    this.text('Date', { x: dateX + 18, width: 40 });
    const signX = frame.x + this.widthOf('Signature', false, this.body) + 6;
    this.rule(signX, dateX, baseline, C.ink);
    const dateLineX = dateX + 18 + this.widthOf('Date', false, this.body) + 6;
    this.rule(dateLineX, frame.x + frame.width, baseline, C.ink);
    this.y = baseline + 6;
    this.field({ label: 'Printed name', value: printedName }, frame);
  }

  private table(block: Extract<Block, { type: 'table' }>, frame: Frame): void {
    const filled = block.rows.some((cells) => cells.some(Boolean));
    const row = TABLE[this.size.forceCompactTable && filled ? 'compact' : block.density];
    const cells = block.columns.map((column, i) => {
      const before = block.columns.slice(0, i).reduce((sum, c) => sum + c.width, 0);
      return {
        column,
        x: frame.x + (frame.width * before) / 100,
        width: (frame.width * column.width) / 100,
      };
    });
    const inner = (cell: (typeof cells)[number]): Frame => ({
      x: cell.x + CELL_PADDING,
      width: cell.width - 2 * CELL_PADDING,
    });
    const right = frame.x + frame.width;

    /** Draws one row of cells, centered top to bottom, with its borders. */
    const drawRow = (
      draw: (column: TableColumn, index: number, cell: Frame) => void,
      minHeight: number,
      padding: number,
      head: boolean
    ) => {
      const heights = cells.map((cell, i) => this.measure(() => draw(cell.column, i, inner(cell))));
      const height = Math.max(minHeight, Math.max(...heights) + 2 * padding);
      const top = this.y;
      if (!this.dry && head) {
        this.doc.rect(frame.x, top, frame.width, height).fillColor(C.shade).fill();
        this.rule(frame.x, right, top, C.rule);
      }
      cells.forEach((cell, i) => {
        this.y = top + (height - heights[i]) / 2;
        draw(cell.column, i, inner(cell));
      });
      if (!this.dry) {
        this.rule(frame.x, right, top + height, head ? C.rule : C.hair, head ? 0.8 : 0.6);
        this.doc.lineWidth(0.6).strokeColor(C.hair);
        for (const x of [frame.x, ...cells.map((cell) => cell.x + cell.width)]) {
          this.doc.moveTo(x, top).lineTo(x, top + height).stroke();
        }
      }
      this.y = top + height;
    };

    const header = () =>
      drawRow(
        (column, _i, cell) => {
          this.text(column.label, cell, { size: 8, leading: 1.2, bold: true, align: column.align });
          if (column.hint) this.text(column.hint, cell, { size: 6.5, leading: 1.2, soft: true });
        },
        0,
        3,
        true
      );
    const body = (values: string[]) =>
      drawRow(
        (column, i, cell) => this.text(values[i] ?? '', cell, { size: row.fontSize, leading: 1.25, align: column.align }),
        row.minHeight,
        row.paddingVertical,
        false
      );

    // Keep the header with the first row; repeat it at the top of each new page.
    const first = block.rows[0];
    this.ensure(this.measure(header) + (first ? this.measure(() => body(first)) : 0));
    header();
    for (const values of block.rows) {
      if (this.ensure(this.measure(() => body(values)))) header();
      body(values);
    }
  }
}

function newDocument(fonts: DocumentFonts, options: ConstructorParameters<typeof PDFDocument>[0]): PDFDocument {
  const doc = new PDFDocument({ ...options, font: fonts.regular });
  doc.registerFont('regular', fonts.regular);
  doc.registerFont('bold', fonts.bold);
  return doc;
}

/** Footer and page number on every page, drawn last so "of N" is known. */
function drawFooters(doc: PDFDocument, pages: { model: DocumentModel; size: Sizing; of: number; n: number }[]): void {
  pages.forEach((page, i) => {
    doc.switchToPage(i);
    // The footer sits in the bottom margin; without this the library would start a new page for it.
    doc.page.margins.bottom = 0;
    const top = PAGE.height - page.size.footerBottom - FOOTER_HEIGHT;
    const width = PAGE.width - 2 * PAGE.side;
    doc.lineWidth(0.6).strokeColor(C.hair).moveTo(PAGE.side, top).lineTo(PAGE.side + width, top).stroke();
    doc.font('regular').fontSize(FOOTER_TEXT).fillColor(C.soft);
    doc.text(page.model.footer, PAGE.side, top + 5.6, { width, align: 'center' });
    if (page.of > 1) {
      doc.text(`Page ${page.n} of ${page.of}`, PAGE.side, top + 5.6, { width, align: 'right' });
    }
  });
}

/**
 * Renders the documents into one PDF, each starting on a new page, and
 * resolves with the file's bytes in chunks.
 */
export async function renderPdfChunks(models: DocumentModel[], fonts: DocumentFonts): Promise<Uint8Array[]> {
  if (models.length === 0) throw new RangeError('renderPdfChunks: no documents to render');
  // Measuring happens on a scratch document so the real one only gets final pages.
  const ruler = newDocument(fonts, { size: 'LETTER' });
  const sizings = models.map((model) => {
    const normal = new Painter(ruler, model, SIZING.normal, true).paint();
    if (normal <= 1) return SIZING.normal;
    return new Painter(ruler, model, SIZING.tight, true).paint() < normal ? SIZING.tight : SIZING.normal;
  });

  const doc = newDocument(fonts, {
    autoFirstPage: false,
    bufferPages: true,
    lang: 'en-US',
    displayTitle: true,
    info: { Title: models.map((model) => model.title).join(', '), Author: 'PDX Benefits Navigator' },
  });
  const output = new Promise<Uint8Array[]>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(chunks));
    doc.on('error', reject);
  });

  const pages: { model: DocumentModel; size: Sizing; of: number; n: number }[] = [];
  let current = 0;
  doc.on('pageAdded', () => pages.push({ model: models[current], size: sizings[current], of: 0, n: 0 }));
  models.forEach((model, i) => {
    current = i;
    doc.addPage(pageOptions(sizings[i]));
    new Painter(doc, model, sizings[i], false).paint();
  });
  for (const model of models) {
    const own = pages.filter((page) => page.model === model);
    own.forEach((page, i) => {
      page.n = i + 1;
      page.of = own.length;
    });
  }
  drawFooters(doc, pages);
  doc.end();
  return output;
}

let bundledFonts: Promise<DocumentFonts> | null = null;

async function fetchFont(url: URL): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load a document font (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

/** The two font files, fetched from this site once and then reused. */
function loadBundledFonts(): Promise<DocumentFonts> {
  bundledFonts ??= Promise.all([
    fetchFont(new URL('../../../app/_fonts/PlusJakartaSans-Regular.ttf', import.meta.url)),
    fetchFont(new URL('../../../app/_fonts/PlusJakartaSans-Bold.ttf', import.meta.url)),
  ]).then(
    ([regular, bold]) => ({ regular, bold }),
    (error: unknown) => {
      bundledFonts = null;
      throw error;
    }
  );
  return bundledFonts;
}

/** Starts fetching the font files early. Failures are left for the real render to report. */
export function preloadFonts(): void {
  loadBundledFonts().catch(() => undefined);
}

/** Renders the documents to a PDF file in memory. */
export async function renderCoveragePdf(models: DocumentModel[]): Promise<Blob> {
  const chunks = await renderPdfChunks(models, await loadBundledFonts());
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}
