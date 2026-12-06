import type { Category, Transaction } from '@/data/types';

import { categorize, cleanMerchant, isCardRepayment, isOwnTransfer } from './categorize';
import type { ParsedStatement, StatementLine } from './types';

export type Skip = 'repayment' | 'transfer' | 'duplicate' | null;

export interface ReviewRow {
  key: string;
  line: StatementLine;
  merchant: string;
  category: Category;
  sure: boolean; // category came from a known merchant
  skip: Skip; // why it is left out of spending and income by default
  include: boolean;
}

const ISSUER_CARD: Record<string, string> = { Citi: 'miles', UOB: 'cashback', 'DBS/POSB': 'everyday' };

export const signed = (l: StatementLine) => (l.direction === 'debit' ? l.amount : -l.amount);

export function sameTx(a: Pick<Transaction, 'date' | 'amount' | 'merchant'>, b: Pick<Transaction, 'date' | 'amount' | 'merchant'>) {
  return a.date === b.date && Math.abs(a.amount - b.amount) < 0.005 && a.merchant.toLowerCase() === b.merchant.toLowerCase();
}

/** Decide how each statement line lands in Wi$ard: as spending, income, a refund, or left out (with the reason). */
export function toReviewRows(st: ParsedStatement, existing: Transaction[], rules: Record<string, Category>): ReviewRow[] {
  return st.lines.map((line, i) => {
    const merchant = cleanMerchant(line.description);
    const repayment = isCardRepayment(line.description) && (st.kind === 'card' ? line.direction === 'credit' : line.direction === 'debit');
    const transfer = !repayment && isOwnTransfer(line.description);
    let category: Category;
    let sure = true;
    if (st.kind === 'bank' && line.direction === 'credit') category = 'Income';
    else {
      const c = categorize(line.description);
      category = rules[merchant] ?? c.category;
      sure = !!rules[merchant] || c.sure;
    }
    const duplicate = existing.some((t) => sameTx(t, { date: line.date, amount: signed(line), merchant }));
    const skip: Skip = duplicate ? 'duplicate' : repayment ? 'repayment' : transfer ? 'transfer' : null;
    return { key: `${i}`, line, merchant, category, sure, skip, include: skip === null };
  });
}

export function cardFor(st: ParsedStatement) {
  return st.kind === 'card' && st.issuer ? (ISSUER_CARD[st.issuer] ?? null) : null;
}

export function toTransactions(st: ParsedStatement, rows: ReviewRow[]): Omit<Transaction, 'id'>[] {
  const cardId = cardFor(st);
  return rows
    .filter((r) => r.include)
    .map((r) => ({
      date: r.line.date,
      merchant: r.merchant,
      amount: signed(r.line),
      category: r.category,
      cardId,
      source: st.kind === 'card' ? 'statement' : 'bank_statement',
    }));
}

/** Where every dollar on the statement went, so the review screen can show that the parts add up to the whole. */
export function breakdown(rows: ReviewRow[]) {
  const sum = (f: (r: ReviewRow) => boolean) => Math.round(rows.filter(f).reduce((a, r) => a + r.line.amount, 0) * 100) / 100;
  return {
    spending: sum((r) => r.include && r.line.direction === 'debit'),
    income: sum((r) => r.include && r.line.direction === 'credit' && r.category === 'Income'),
    refunds: sum((r) => r.include && r.line.direction === 'credit' && r.category !== 'Income'),
    leftOut: sum((r) => !r.include),
  };
}
