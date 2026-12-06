import type { Cell, Direction, ParsedStatement, Row, StatementKind, StatementLine, StatementSummary } from './types';

const MON: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const MON_RE = '(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*';

const ISSUERS: [RegExp, string][] = [
  [/\bposb\b/i, 'DBS/POSB'],
  [/\bdbs\b/i, 'DBS/POSB'],
  [/\bocbc\b/i, 'OCBC'],
  [/\buob\b|united overseas bank/i, 'UOB'],
  [/\bciti(bank)?\b/i, 'Citi'],
  [/\bhsbc\b/i, 'HSBC'],
  [/standard chartered|\bstanchart\b/i, 'Standard Chartered'],
  [/american express|\bamex\b/i, 'AMEX'],
  [/\bmaybank\b/i, 'Maybank'],
  [/\bchase\b/i, 'Chase'],
  [/\bbarclays\b/i, 'Barclays'],
];

/** An amount with exactly two decimals, optionally signed, bracketed or marked CR/DR. */
const MONEY = /^(?:S\$|\$|RM|£)?\s*(\()?\s*(-)?\s*(?:S\$|\$)?(\d{1,3}(?:,\d{3})*|\d+)\.(\d{2})\s*(\))?\s*(CR|DR|Cr|Dr|-)?$/;

export interface Money {
  value: number; // positive
  negative: boolean; // bracketed, minus sign, or CR
  cell: Cell;
}

export function parseMoney(cell: Cell): Money | null {
  const m = cell.text.replace(/\s+/g, ' ').trim().match(MONEY);
  if (!m) return null;
  const value = Number(m[3].replace(/,/g, '') + '.' + m[4]);
  const negative = !!(m[1] && m[5]) || !!m[2] || /^cr$/i.test(m[6] ?? '') || m[6] === '-';
  return { value, negative, cell };
}

interface DateHit {
  day: number;
  month: number;
  year?: number;
  length: number; // characters consumed at the start of the text
}

const DATE_PATTERNS: [RegExp, (m: RegExpMatchArray) => Omit<DateHit, 'length'> | null][] = [
  // 05 Nov 2026, 5-Nov-26, 05 NOV
  [new RegExp(`^(\\d{1,2})[\\s\\-/.]?${MON_RE}(?:[\\s,]+(\\d{4})|[\\-/.'](\\d{4}|\\d{2}))?\\b`, 'i'), (m) => ({ day: +m[1], month: MON[m[2].toLowerCase().slice(0, 3)], year: yr(m[3] ?? m[4]) })],
  // Nov 05 2026, Nov 5
  [new RegExp(`^${MON_RE}[\\s.]+(\\d{1,2})(?:,?\\s+(\\d{4}))?\\b`, 'i'), (m) => ({ day: +m[2], month: MON[m[1].toLowerCase().slice(0, 3)], year: yr(m[3]) })],
  // 05/11/2026, 05-11-26, 05.11.2026, 05/11
  [/^(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{4}|\d{2}))?(?![\d.,])/, (m) => ({ day: +m[1], month: +m[2], year: yr(m[3]) })],
  // 2026-11-05
  [/^(\d{4})-(\d{2})-(\d{2})\b/, (m) => ({ day: +m[3], month: +m[2], year: +m[1] })],
];

function yr(s?: string) {
  if (!s) return undefined;
  const n = +s;
  return s.length === 2 ? 2000 + n : n;
}

export function leadingDate(text: string): DateHit | null {
  const t = text.trim();
  for (const [re, f] of DATE_PATTERNS) {
    const m = t.match(re);
    if (!m) continue;
    const d = f(m);
    if (d && d.month >= 1 && d.month <= 12 && d.day >= 1 && d.day <= 31) return { ...d, length: (text.length - t.length) + m[0].length };
  }
  return null;
}

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Find the statement date (or the end of the statement period) to give year-less dates a year. */
function findPeriodEnd(rows: Row[]): string | null {
  const labelled = /(statement date|statement period|period|as at|as of|to|until|through|ending)\b[:\s]*/i;
  for (const r of rows.slice(0, 80)) {
    const t = r.text;
    if (!/(statement|period|as at|as of)/i.test(t)) continue;
    // Prefer the last full date on the line (the end of "1 Nov 2026 to 30 Nov 2026").
    const dates = [...t.matchAll(new RegExp(`(\\d{1,2})[\\s\\-/.]?${MON_RE}[\\s\\-/.,]+(\\d{4})|(\\d{1,2})[/\\-.](\\d{1,2})[/\\-.](\\d{4})|${MON_RE}\\s+(\\d{1,2}),?\\s+(\\d{4})`, 'gi'))];
    if (dates.length && labelled.test(t)) {
      const m = dates[dates.length - 1];
      if (m[1]) return iso(+m[3], MON[m[2].toLowerCase().slice(0, 3)], +m[1]);
      if (m[4]) return iso(+m[6], +m[5], +m[4]);
      if (m[7]) return iso(+m[9], MON[m[7].toLowerCase().slice(0, 3)], +m[8]);
    }
  }
  return null;
}

const SUMMARY = {
  opening: /(balance brought forward|balance b\/f|opening balance|previous (statement )?balance|last statement balance|balance from previous statement|beginning balance)/i,
  closing: /(balance carried forward|balance c\/f|closing balance|new balance|statement balance|total (amount|balance) due|current balance|ending balance|outstanding balance)/i,
  totalDebits: /(total (withdrawals?|debits?|purchases|charges|spend(ing)?|money out))/i,
  totalCredits: /(total (deposits?|credits?|payments? and credits|money in))/i,
};
const IGNORE = /(minimum (payment|amount|sum)|credit limit|available (credit|limit|balance)|cash advance limit|payment due date|due date|rewards?|points|miles|interest rate|annual fee|page \d+|sub-?total|^total\b)/i;
const CREDIT_WORDS = /(salary|payroll|giro credit|interest (earned|credit|paid)|\binterest\b|refund|reversal|rebate|cash ?back|deposit|incoming|received|transfer from|paynow from|fast from|inward|credit adjustment|payment\s*-?\s*thank you|payment received|bonus|dividend)/i;

function detectKind(text: string): StatementKind {
  const card = (text.match(/(credit card|card number|card no|minimum payment|payment due date|credit limit|cardmember|card member)/gi) ?? []).length;
  const bank = (text.match(/(account number|account no|savings|current account|withdrawal|deposit|balance brought forward|opening balance)/gi) ?? []).length;
  return card > bank ? 'card' : 'bank';
}

interface Columns {
  debit?: number; // right edge of the money-out column header
  credit?: number;
  balance?: number;
}

function findColumns(row: Row): Columns | null {
  const cols: Columns = {};
  for (const c of row.cells) {
    const t = c.text.toLowerCase();
    if (/^(withdrawals?|debits?|money out|paid out|out|amount out|debit amount|withdrawal \(s?\$?\))/.test(t)) cols.debit = c.right;
    else if (/^(deposits?|credits?|money in|paid in|in|amount in|credit amount|deposit \(s?\$?\))/.test(t)) cols.credit = c.right;
    else if (/^balance/.test(t)) cols.balance = c.right;
  }
  return cols.debit !== undefined && cols.credit !== undefined ? cols : null;
}

export function parseRows(rows: Row[]): ParsedStatement {
  const all = rows.map((r) => r.text).join('\n');
  const kind = detectKind(all);
  const issuer = ISSUERS.find(([re]) => re.test(all))?.[1] ?? null;
  const currency = /\b(MYR|RM)\b/.test(all) ? 'MYR' : /\bUSD\b|US\$/.test(all) ? 'USD' : /\bGBP\b|£/.test(all) ? 'GBP' : 'SGD';
  const periodEnd = findPeriodEnd(rows);
  const endY = periodEnd ? +periodEnd.slice(0, 4) : new Date().getFullYear();
  const endM = periodEnd ? +periodEnd.slice(5, 7) : 12;

  const summary: StatementSummary = {};
  const lines: StatementLine[] = [];
  const unread: string[] = [];
  let cols: Columns | null = null;
  let last: StatementLine | null = null;
  let lastRow: Row | null = null;
  let lastDate: string | null = null;
  let extraLines = 0;
  let inTable = false;

  const yearFor = (month: number, year?: number) => year ?? (month > endM ? endY - 1 : endY);

  for (const row of rows) {
    const header = findColumns(row);
    if (header) {
      cols = header;
      inTable = true;
      last = null;
      continue;
    }
    if (/^(date|transaction date|trans date|post(ing)? date)\b/i.test(row.text) && /(description|details|transaction|particulars)/i.test(row.text)) {
      inTable = true;
      last = null;
      continue;
    }

    const money = row.cells.map(parseMoney).filter((m): m is Money => !!m);
    // A lone "CR" cell right after an amount marks that amount as a credit.
    row.cells.forEach((c, i) => {
      if (/^cr$/i.test(c.text)) {
        const m = money.find((x) => x.cell === row.cells[i - 1]);
        if (m) m.negative = true;
      }
    });
    const text = row.text;
    const date = leadingDate(text);

    // Summary lines (no leading date, or a dated "balance brought forward").
    const label = text.replace(/[\d,.$()\s-]+(CR|DR)?\s*$/i, '');
    let matched = false;
    for (const key of ['opening', 'closing', 'totalDebits', 'totalCredits'] as const) {
      if (SUMMARY[key].test(label) && money.length) {
        const m = money[money.length - 1];
        const v = m.negative ? -m.value : m.value;
        if (key === 'opening') summary.opening ??= v; // first one: later pages repeat the carried-forward figure
        else if (key === 'closing') summary.closing = v; // last one wins
        else summary[key] = m.value;
        matched = true;
        break;
      }
    }
    if (matched) {
      last = null;
      continue;
    }

    if (date && money.length) {
      // Description: the text after the date(s), before the first amount.
      let rest = text.slice(date.length).trim();
      const second = leadingDate(rest);
      if (second) rest = rest.slice(second.length).trim();
      const firstMoneyAt = rest.search(new RegExp(`\\s*${escapeRe(money[0].cell.text)}`));
      let description = (firstMoneyAt > 0 ? rest.slice(0, firstMoneyAt) : rest).replace(/\s{2,}/g, ' ').trim();
      if (!description) description = 'Transaction';
      const line = makeLine(money, cols, kind, description, last?.balance, iso(yearFor(date.month, date.year), date.month, date.day), row.page);
      lines.push(line);
      last = line;
      lastRow = row;
      lastDate = line.date;
      extraLines = 0;
      inTable = true;
      continue;
    }

    // A dated row with no amount, or an undated row with an amount, inside the table:
    // some banks print the date once per day, or wrap the amount onto the next line.
    if (!date && money.length && inTable && lastDate && !IGNORE.test(text)) {
      const description = text.slice(0, text.indexOf(money[0].cell.text)).replace(/\s{2,}/g, ' ').trim();
      if (description) {
        const line = makeLine(money, cols, kind, description, last?.balance, lastDate, row.page);
        lines.push(line);
        last = line;
        lastRow = row;
        extraLines = 0;
        continue;
      }
    }

    // Continuation of the previous description (wrapped text, reference numbers, foreign currency notes such as "USD 8.99").
    const fxNote = /^[A-Z]{3}\s?[\d,]+\.\d{2}$/.test(text.trim());
    if ((!money.length || fxNote) && last && lastRow && row.page === lastRow.page && row.y - lastRow.y < 30 && extraLines < 2 && !date && !IGNORE.test(text)) {
      if (!/^(page|statement|account|continued|transaction details)/i.test(text)) {
        last.description = `${last.description} ${text.replace(/\s{2,}/g, ' ')}`.trim();
        extraLines++;
        lastRow = row;
        continue;
      }
    }

    if (money.length && !fxNote && !IGNORE.test(text) && !/^(card|account) (no|number)/i.test(text)) unread.push(text);
    if (!money.length) last = extraLines >= 2 ? null : last;
  }

  for (const l of lines) l.description = tidy(l.description);
  return { kind, issuer, currency, periodEnd, lines, summary, unread, source: 'parser' };
}

function makeLine(money: Money[], cols: Columns | null, kind: StatementKind, description: string, prevBalance: number | undefined, date: string, page: number): StatementLine {
  let amount: Money;
  let balance: number | undefined;
  let direction: Direction | null = null;

  if (kind === 'bank' && money.length >= 2) {
    const b = money[money.length - 1];
    balance = b.negative ? -b.value : b.value;
    amount = money[money.length - 2];
  } else {
    amount = money[money.length - 1];
  }

  if (cols && kind === 'bank') {
    const r = amount.cell.right;
    direction = Math.abs(r - (cols.credit ?? -1e9)) < Math.abs(r - (cols.debit ?? -1e9)) ? 'credit' : 'debit';
  }
  if (!direction && balance !== undefined && prevBalance !== undefined) {
    if (Math.abs(prevBalance - amount.value - balance) < 0.005) direction = 'debit';
    else if (Math.abs(prevBalance + amount.value - balance) < 0.005) direction = 'credit';
  }
  if (!direction && amount.negative) direction = 'credit';
  if (!direction) direction = kind === 'bank' && CREDIT_WORDS.test(description) ? 'credit' : kind === 'card' && /payment\s*-?\s*thank you|refund|reversal/i.test(description) && amount.negative ? 'credit' : 'debit';

  return { date, description, amount: amount.value, direction, balance, page };
}

function tidy(s: string) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+(SG|SGP|SINGAPORE)\s*$/i, '')
    .trim();
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectIssuer(text: string) {
  return ISSUERS.find(([re]) => re.test(text))?.[1] ?? null;
}
