import { parseRows } from './parse';
import { NotAPdf, PasswordRequired, readRows, type PdfJs } from './pdfText';
import { reconcile } from './reconcile';
import type { ParsedStatement, Reconciliation } from './types';

export * from './types';
export { PasswordRequired } from './pdfText';
export { reconcile } from './reconcile';
export { categorize, cleanMerchant, isCardRepayment, isOwnTransfer } from './categorize';

export type Rejection =
  | { code: 'not-pdf'; message: string }
  | { code: 'password'; message: string; incorrect: boolean }
  | { code: 'scanned'; message: string }
  | { code: 'not-statement'; message: string }
  | { code: 'no-transactions'; message: string };

export type Analysis = { ok: true; statement: ParsedStatement; check: Reconciliation; pages: number } | { ok: false; reason: Rejection };

const STATEMENT_WORDS = /(statement|account (number|no)|card (number|no)|balance|transactions?)/i;

/** Screen a file, read its transactions and check that they add up. Nothing leaves the device. */
export async function analysePdf(pdfjs: PdfJs, data: Uint8Array, password?: string): Promise<Analysis> {
  let read;
  try {
    read = await readRows(pdfjs, data, password);
  } catch (e) {
    if (e instanceof NotAPdf) return { ok: false, reason: { code: 'not-pdf', message: 'This file is not a PDF. Download the statement as a PDF from your bank and try again.' } };
    if (e instanceof PasswordRequired)
      return { ok: false, reason: { code: 'password', incorrect: e.incorrect, message: e.incorrect ? 'That password did not open the PDF. Try again.' : 'This statement is password-protected. Enter the password your bank gave you (often your NRIC or date of birth).' } };
    throw e;
  }
  const { rows, pages, chars } = read;
  if (chars < 80) return { ok: false, reason: { code: 'scanned', message: 'This PDF is a scanned image with no readable text, so it cannot be read on your device.' } };
  const text = rows.map((r) => r.text).join('\n');
  const statement = parseRows(rows);
  const looksLikeStatement = STATEMENT_WORDS.test(text) && (statement.issuer !== null || statement.summary.opening !== undefined || statement.summary.closing !== undefined);
  if (!looksLikeStatement) return { ok: false, reason: { code: 'not-statement', message: 'This does not look like a bank or card statement: no bank name, balance or transaction table was found.' } };
  if (statement.lines.length === 0) return { ok: false, reason: { code: 'no-transactions', message: 'This looks like a statement, but no transaction lines could be read from its layout.' } };
  return { ok: true, statement, check: reconcile(statement), pages };
}
