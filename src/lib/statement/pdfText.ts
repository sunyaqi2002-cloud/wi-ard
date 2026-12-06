import type { Cell, Row } from './types';

/** The subset of pdf.js this module uses, so web and Node can each pass in their own build. */
export interface PdfJs {
  getDocument(src: { data: Uint8Array; password?: string; isEvalSupported?: boolean }): { promise: Promise<PdfDoc>; destroy(): Promise<void> };
}
interface PdfDoc {
  numPages: number;
  getPage(n: number): Promise<{
    getViewport(o: { scale: number }): { height: number };
    getTextContent(): Promise<{ items: unknown[] }>;
  }>;
}
interface TextItem {
  str: string;
  transform: number[];
  width: number;
}

export class PasswordRequired extends Error {
  constructor(public incorrect: boolean) {
    super(incorrect ? 'Incorrect password' : 'Password required');
  }
}
export class NotAPdf extends Error {}

export function isPdf(data: Uint8Array) {
  return data.length > 4 && data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46; // %PDF
}

/** Read every text item with its position and rebuild the visual rows of each page. */
export async function readRows(pdfjs: PdfJs, data: Uint8Array, password?: string): Promise<{ rows: Row[]; pages: number; chars: number }> {
  if (!isPdf(data)) throw new NotAPdf('This file is not a PDF.');
  let doc: PdfDoc;
  const task = pdfjs.getDocument({ data: data.slice(), password, isEvalSupported: false });
  try {
    doc = await task.promise;
  } catch (e) {
    const err = e as { name?: string; code?: number };
    if (err?.name === 'PasswordException') throw new PasswordRequired(err.code === 2);
    throw e;
  }
  const rows: Row[] = [];
  let chars = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const height = page.getViewport({ scale: 1 }).height;
    const content = await page.getTextContent();
    const items = (content.items as TextItem[])
      .filter((i) => typeof i.str === 'string' && i.str.trim() !== '')
      .map((i) => ({ str: i.str, x: i.transform[4], y: height - i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 8 }));
    chars += items.reduce((a, i) => a + i.str.length, 0);
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    const lines: (typeof items)[] = [];
    for (const it of items) {
      const line = lines.find((l) => Math.abs(l[0].y - it.y) <= Math.max(2, it.h * 0.35));
      if (line) line.push(it);
      else lines.push([it]);
    }
    for (const line of lines) {
      line.sort((a, b) => a.x - b.x);
      const cells: Cell[] = [];
      for (const it of line) {
        const prev = cells[cells.length - 1];
        const gap = prev ? it.x - prev.right : Infinity;
        const space = it.h * 0.25;
        if (prev && gap < space * 0.5) {
          prev.text += it.str;
          prev.right = it.x + it.w;
        } else if (prev && gap < space * 2.2) {
          prev.text += ' ' + it.str;
          prev.right = it.x + it.w;
        } else cells.push({ text: it.str, x: it.x, right: it.x + it.w });
      }
      for (const c of cells) c.text = c.text.replace(/\s+/g, ' ').trim();
      rows.push({ page: p, y: line[0].y, cells, text: cells.map((c) => c.text).join('  ') });
    }
  }
  const pages = doc.numPages;
  await task.destroy();
  return { rows, pages, chars };
}
