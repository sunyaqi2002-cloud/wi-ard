/**
 * Prototype stand-in for statement extraction.
 *
 * In the real app the PDF is uploaded to Supabase Storage and a worker job
 * (contracts/jobs.md) runs an issuer template, falls back to Claude Haiku when no
 * template matches, checks the sum against the statement total, then deletes the PDF.
 * Here we produce a deterministic sample statement so the review flow can be tried.
 */
import { MERCHANTS, rng } from '@/data/sample';
import { CATEGORIES, ISSUERS, type Category, type Transaction } from '@/data/types';
import { iso } from '@/lib/format';

export const ISSUER_CARD: Record<string, string> = { Citi: 'miles', UOB: 'cashback', 'DBS/POSB': 'everyday' };

export function detectIssuer(fileName: string): string | null {
  const f = fileName.toLowerCase();
  const map: [RegExp, string][] = [
    [/dbs|posb/, 'DBS/POSB'],
    [/ocbc/, 'OCBC'],
    [/uob/, 'UOB'],
    [/citi/, 'Citi'],
    [/hsbc/, 'HSBC'],
    [/stanchart|standard.?chartered|\bscb?\b/, 'Standard Chartered'],
    [/amex|american.?express/, 'AMEX'],
  ];
  return map.find(([re]) => re.test(f))?.[1] ?? null;
}

const hash = (s: string) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;

export function extractCardStatement(issuer: string, today: Date, cardId: string | null): { rows: Transaction[]; total: number; method: 'template' | 'ai' } {
  const month = iso(today).slice(0, 7);
  const r = rng(hash(issuer + month));
  const lastDay = Math.max(1, today.getDate());
  const count = 8 + Math.floor(r() * 7);
  const cats = CATEGORIES.filter((c) => c !== 'Travel');
  const rows: Transaction[] = [];
  for (let i = 0; i < count; i++) {
    const category = cats[Math.floor(r() * cats.length)] as Category;
    const names = MERCHANTS[category];
    const day = 1 + Math.floor(r() * lastDay);
    rows.push({
      id: `x${i}`,
      date: `${month}-${String(day).padStart(2, '0')}`,
      merchant: names[Math.floor(r() * names.length)],
      amount: Math.round((4 + r() * (category === 'Shopping' ? 120 : 55)) * 100) / 100,
      category,
      cardId,
      source: 'statement',
    });
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  const total = Math.round(rows.reduce((a, t) => a + t.amount, 0) * 100) / 100;
  return { rows, total, method: (ISSUERS as readonly string[]).includes(issuer) ? 'template' : 'ai' };
}

export function extractBankStatement(today: Date): { rows: Transaction[]; total: number } {
  const month = iso(today).slice(0, 7);
  const day = String(Math.max(1, Math.min(today.getDate(), 28))).padStart(2, '0');
  const rows: Transaction[] = [
    { id: 'b1', date: `${month}-${day}`, merchant: 'Interest earned', amount: -6.42, category: 'Income', cardId: null, source: 'bank_statement' },
    { id: 'b2', date: `${month}-01`, merchant: 'Freelance design job', amount: -380, category: 'Income', cardId: null, source: 'bank_statement' },
  ];
  return { rows, total: -rows.reduce((a, t) => a + t.amount, 0) };
}

export const sameTx = (a: Transaction, b: Transaction) => a.date === b.date && a.merchant === b.merchant && Math.abs(a.amount - b.amount) < 0.005;
