/** A cell of text on one line of a PDF page, with its horizontal extent. */
export interface Cell {
  text: string;
  x: number; // left edge
  right: number; // right edge
}

/** One visual line of a PDF page, top to bottom. */
export interface Row {
  page: number;
  y: number; // distance from the top of the page
  cells: Cell[];
  text: string;
}

export type Direction = 'debit' | 'credit'; // debit = money out (or a card purchase), credit = money in (or a card refund/payment)

export interface StatementLine {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // always positive
  direction: Direction;
  balance?: number; // running balance printed on the line, if any
  page: number;
}

export type StatementKind = 'card' | 'bank';

export interface StatementSummary {
  opening?: number; // bank: balance brought forward; card: previous balance
  closing?: number; // bank: balance carried forward; card: new balance / total due
  totalDebits?: number;
  totalCredits?: number;
}

export interface ParsedStatement {
  kind: StatementKind;
  issuer: string | null;
  currency: string;
  periodEnd: string | null; // YYYY-MM-DD
  lines: StatementLine[];
  summary: StatementSummary;
  unread: string[]; // lines that carry an amount but were not understood
  source: 'parser' | 'ai';
}

export interface Check {
  label: string;
  expected: number;
  actual: number;
  ok: boolean;
}

export interface Reconciliation {
  status: 'verified' | 'mismatch' | 'unverified';
  debits: number;
  credits: number;
  checks: Check[];
  balanceBreaks: number; // lines whose printed running balance does not follow from the previous one
}
