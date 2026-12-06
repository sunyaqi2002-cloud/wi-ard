import type { Check, ParsedStatement, Reconciliation } from './types';

const cents = (n: number) => Math.round(n * 100);
const near = (a: number, b: number) => Math.abs(cents(a) - cents(b)) <= 1;

/**
 * Check that the transactions read from a statement add up to the statement's own figures.
 * Bank: opening + money in − money out = closing, and every printed running balance follows from the last.
 * Card: previous balance + purchases − credits (refunds and payments) = new balance.
 */
export function reconcile(st: ParsedStatement): Reconciliation {
  const debits = cents(st.lines.filter((l) => l.direction === 'debit').reduce((a, l) => a + l.amount, 0)) / 100;
  const credits = cents(st.lines.filter((l) => l.direction === 'credit').reduce((a, l) => a + l.amount, 0)) / 100;
  const checks: Check[] = [];
  const { opening, closing, totalDebits, totalCredits } = st.summary;

  if (opening !== undefined && closing !== undefined) {
    const expected = st.kind === 'bank' ? opening + credits - debits : opening + debits - credits;
    checks.push({
      label: st.kind === 'bank' ? 'Opening balance + money in − money out = closing balance' : 'Previous balance + purchases − payments and refunds = new balance',
      expected: closing,
      actual: cents(expected) / 100,
      ok: near(expected, closing),
    });
  }
  if (totalDebits !== undefined) checks.push({ label: st.kind === 'bank' ? 'Total withdrawals on the statement' : 'Total purchases on the statement', expected: totalDebits, actual: debits, ok: near(debits, totalDebits) });
  if (totalCredits !== undefined) checks.push({ label: st.kind === 'bank' ? 'Total deposits on the statement' : 'Total credits on the statement', expected: totalCredits, actual: credits, ok: near(credits, totalCredits) });

  // Running balances: each printed balance must follow from the one before it.
  let balanceBreaks = 0;
  let prev = opening;
  let followed = 0;
  for (const l of st.lines) {
    if (l.balance === undefined) {
      if (prev !== undefined) prev = l.direction === 'credit' ? prev + l.amount : prev - l.amount;
      continue;
    }
    if (prev !== undefined) {
      const expected = l.direction === 'credit' ? prev + l.amount : prev - l.amount;
      if (!near(expected, l.balance)) balanceBreaks++;
      else followed++;
    }
    prev = l.balance;
  }
  if (followed + balanceBreaks > 0) {
    checks.push({ label: 'Every running balance follows from the line before', expected: followed + balanceBreaks, actual: followed, ok: balanceBreaks === 0 });
  }

  // Dates: every line must fall inside the statement period (or the two months before its end, when no start is printed).
  if (st.periodEnd && st.lines.length) {
    const end = new Date(st.periodEnd + 'T00:00:00').getTime();
    const outside = st.lines.filter((l) => {
      const t = new Date(l.date + 'T00:00:00').getTime();
      return Number.isNaN(t) || t > end + 86400000 || t < end - 70 * 86400000;
    }).length;
    checks.push({ label: 'All dates fall within the statement period', expected: st.lines.length, actual: st.lines.length - outside, ok: outside === 0 });
  }

  const status = checks.length === 0 ? 'unverified' : checks.every((c) => c.ok) ? 'verified' : 'mismatch';
  return { status, debits, credits, checks, balanceBreaks };
}
