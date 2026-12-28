/**
 * The part of PDFKit this folder uses. PDFKit ships no type declarations;
 * extend this as `pdf.ts` needs more of it.
 */
declare module 'pdfkit' {
  export interface PageMargins {
    top: number;
    bottom: number;
    left: number;
    right: number;
  }

  export interface PageOptions {
    size?: 'LETTER';
    margins?: PageMargins;
  }

  export interface DocumentOptions extends PageOptions {
    autoFirstPage?: boolean;
    /** Keep every page open until `end()` so footers can be added last. */
    bufferPages?: boolean;
    /** Default font: the bytes of a font file. */
    font?: Uint8Array;
    info?: { Title?: string; Author?: string };
    lang?: string;
    displayTitle?: boolean;
  }

  export interface TextOptions {
    width?: number;
    align?: 'left' | 'center' | 'right';
    /** Extra space after each line, in points. */
    lineGap?: number;
    /** The next `text()` call carries on in the same paragraph. */
    continued?: boolean;
    characterSpacing?: number;
  }

  export class PDFDocument {
    constructor(options?: DocumentOptions);
    x: number;
    y: number;
    page: { width: number; height: number; margins: PageMargins };
    on(event: 'data', listener: (chunk: Uint8Array) => void): this;
    on(event: 'end' | 'pageAdded', listener: () => void): this;
    on(event: 'error', listener: (error: Error) => void): this;
    addPage(options?: PageOptions): this;
    bufferedPageRange(): { start: number; count: number };
    switchToPage(index: number): void;
    end(): void;
    registerFont(name: string, source: Uint8Array): this;
    font(name: string): this;
    fontSize(size: number): this;
    currentLineHeight(includeGap?: boolean): number;
    widthOfString(text: string, options?: TextOptions): number;
    heightOfString(text: string, options?: TextOptions): number;
    text(text: string, x: number, y: number, options?: TextOptions): this;
    text(text: string, options?: TextOptions): this;
    fillColor(color: string): this;
    strokeColor(color: string): this;
    lineWidth(width: number): this;
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    rect(x: number, y: number, width: number, height: number): this;
    stroke(): this;
    fill(): this;
  }
}
