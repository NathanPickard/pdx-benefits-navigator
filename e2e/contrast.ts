import type { Locator, Page } from '@playwright/test';

/** WCAG 1.4.11: control boundaries and meaningful graphics. */
export const GRAPHIC_MIN_RATIO = 3;
/** WCAG 1.4.3: body text. */
export const TEXT_MIN_RATIO = 4.5;

type Rgb = [number, number, number];
type Part = 'color' | 'border' | 'outline' | 'background';

/** A group of text elements that share one rendered color pair below its minimum. */
export interface LowContrastText {
  ratio: number;
  required: number;
  count: number;
  example: string;
}

interface ContrastApi {
  lowContrastText: () => LowContrastText[];
  /** Contrast of the element's own color (text, or an icon's `currentColor`) against what is behind it. */
  colorRatio: (el: Element) => number;
  /** Contrast of the element's border against what is outside it; 0 when it has none. */
  borderRatio: (el: Element) => number;
  /** Contrast of the element's outline against what is outside it; 0 when it has none. */
  outlineRatio: (el: Element) => number;
  /** Contrast of the element's inset ring (a blur-free inset `box-shadow`) against what is outside it; 0 when it has none. */
  ringRatio: (el: Element) => number;
  /** Contrast of a text field's placeholder against the field. */
  placeholderRatio: (el: Element) => number;
  /** Contrast between the borders of two elements. */
  borderDifference: (a: Element, b: Element) => number;
  /** Rendered `[r, g, b]` of one part of the element. */
  rendered: (el: Element, part: Part) => Rgb;
  /** Rendered `[r, g, b]` of a color token such as `--danger-soft`. */
  token: (name: string) => Rgb;
}

declare global {
  interface Window {
    __contrast: ContrastApi;
  }
}

/**
 * Runs in the page. Colors are resolved by the browser (so `oklch()` and alpha
 * work) by painting them onto a one-pixel canvas. Backgrounds are the stack of
 * `background-color`s behind an element; background images are not read.
 */
function installContrastApi(): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is unavailable');

  const paint = (base: Rgb, color: string, alpha = 1): Rgb => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;
    ctx.fillRect(0, 0, 1, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    ctx.globalAlpha = 1;
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const luminance = (c: Rgb): number => {
    const channel = (v: number) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
  };
  const ratio = (a: Rgb, b: Rgb): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const ancestors = (el: Element): Element[] => {
    const chain: Element[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
    return chain;
  };
  /** The opaque color behind `el`; with `includeOwn`, behind its content. */
  const backdrop = (el: Element, includeOwn: boolean): Rgb => {
    const chain = ancestors(el);
    const layers = includeOwn ? chain : chain.slice(0, -1);
    return layers.reduce<Rgb>((base, n) => paint(base, getComputedStyle(n).backgroundColor), [255, 255, 255]);
  };
  const opacity = (el: Element): number =>
    ancestors(el).reduce((o, n) => o * parseFloat(getComputedStyle(n).opacity), 1);
  const isVisible = (el: Element): boolean => {
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };
  const ownText = (el: Element): string =>
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => (n.textContent ?? '').trim())
      .join(' ')
      .trim();

  const SKIPPED = 'script, style, .sr-only, [data-sonner-toaster], button:disabled, [aria-disabled="true"]';
  /** Separators such as "·" carry no information. */
  const PUNCTUATION_ONLY = /^[\s·•|/—–-]+$/;
  const LARGE_PX = 24;
  const LARGE_BOLD_PX = 18.66;
  const BOLD = 700;
  const LARGE_TEXT_MIN = 3;
  const TEXT_MIN = 4.5;
  /** Commas between shadows, not the ones inside a color such as `rgb(1, 2, 3)`. */
  const SHADOW_SEPARATOR = /,(?![^(]*\))/;
  /** A computed inset shadow with no offset and no blur: captures its color and its spread. */
  const INSET_RING = /^(.+?) 0px 0px 0px (-?[\d.]+)px inset$/;

  const rendered: ContrastApi['rendered'] = (el, part) => {
    const style = getComputedStyle(el);
    if (part === 'background') return backdrop(el, true);
    if (part === 'border') return paint(backdrop(el, false), style.borderTopColor);
    if (part === 'outline') return paint(backdrop(el, false), style.outlineColor);
    return paint(backdrop(el, true), style.color, opacity(el));
  };

  window.__contrast = {
    rendered,
    token: (name) => paint([255, 255, 255], getComputedStyle(document.documentElement).getPropertyValue(name)),
    colorRatio: (el) => ratio(rendered(el, 'color'), backdrop(el, true)),
    borderRatio: (el) => {
      // The computed width is 0 whenever the style is `none` or `hidden`.
      if (parseFloat(getComputedStyle(el).borderTopWidth) === 0) return 0;
      return ratio(rendered(el, 'border'), backdrop(el, false));
    },
    outlineRatio: (el) => {
      const style = getComputedStyle(el);
      if (style.outlineStyle === 'none' || parseFloat(style.outlineWidth) === 0) return 0;
      return ratio(rendered(el, 'outline'), backdrop(el, false));
    },
    ringRatio: (el) => {
      const ring = getComputedStyle(el)
        .boxShadow.split(SHADOW_SEPARATOR)
        .map((shadow) => INSET_RING.exec(shadow.trim()))
        .find((match) => match !== null && parseFloat(match[2]) > 0);
      if (!ring) return 0;
      return ratio(paint(backdrop(el, true), ring[1]), backdrop(el, false));
    },
    placeholderRatio: (el) => {
      const field = backdrop(el, true);
      return ratio(paint(field, getComputedStyle(el, '::placeholder').color), field);
    },
    borderDifference: (a, b) => ratio(rendered(a, 'border'), rendered(b, 'border')),
    lowContrastText: () => {
      const groups = new Map<string, LowContrastText>();
      for (const el of document.querySelectorAll('body *')) {
        if (!isVisible(el) || el.closest(SKIPPED)) continue;
        const text = ownText(el);
        if (!text || PUNCTUATION_ONLY.test(text)) continue;
        const style = getComputedStyle(el);
        const size = parseFloat(style.fontSize);
        const isLarge = size >= LARGE_PX || (size >= LARGE_BOLD_PX && parseInt(style.fontWeight, 10) >= BOLD);
        const required = isLarge ? LARGE_TEXT_MIN : TEXT_MIN;
        const fg = rendered(el, 'color');
        const bg = backdrop(el, true);
        const measured = ratio(fg, bg);
        if (measured >= required) continue;
        const key = `${fg.join(',')} on ${bg.join(',')} / ${required}`;
        const group = groups.get(key);
        groups.set(key, {
          ratio: Math.round(measured * 100) / 100,
          required,
          count: (group?.count ?? 0) + 1,
          example: group?.example ?? text.slice(0, 48),
        });
      }
      return Array.from(groups.values()).sort((a, b) => a.ratio - b.ratio);
    },
  };
}

/** Makes `window.__contrast` available on every page this `page` loads. Call before `goto`. */
export async function installContrast(page: Page): Promise<void> {
  await page.addInitScript(installContrastApi);
}

/** Every group of visible text on the page that is below its required contrast. */
export function lowContrastText(page: Page): Promise<LowContrastText[]> {
  return page.evaluate(() => window.__contrast.lowContrastText());
}

export function colorRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => window.__contrast.colorRatio(el));
}

export function borderRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => window.__contrast.borderRatio(el));
}

export function outlineRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => window.__contrast.outlineRatio(el));
}

export function ringRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => window.__contrast.ringRatio(el));
}

export function placeholderRatio(target: Locator): Promise<number> {
  return target.evaluate((el) => window.__contrast.placeholderRatio(el));
}

/** Contrast between the borders of two elements, for telling two states apart. */
export async function borderDifference(a: Locator, b: Locator): Promise<number> {
  const other = await b.elementHandle();
  return a.evaluate((el, o) => window.__contrast.borderDifference(el, o as Element), other);
}

export function renderedColor(target: Locator, part: Part): Promise<Rgb> {
  return target.evaluate((el, p) => window.__contrast.rendered(el, p), part);
}

/** The rendered color of a token, for checking that a fill is the one intended. */
export function tokenColor(page: Page, name: string): Promise<Rgb> {
  return page.evaluate((n) => window.__contrast.token(n), name);
}

/** How far red must lead green for a color to read as red, not green. */
const RED_LEAD = 60;
/** How far green may lead blue in a red; in the palette's ambers it leads by 60 or more. */
const RED_MAX_GREEN_OVER_BLUE = 30;

export function isRed([r, g, b]: Rgb): boolean {
  return r - g >= RED_LEAD && g - b <= RED_MAX_GREEN_OVER_BLUE;
}

/** Red or amber: anything but the green accent. */
export function isWarm([r, g]: Rgb): boolean {
  return r > g;
}
