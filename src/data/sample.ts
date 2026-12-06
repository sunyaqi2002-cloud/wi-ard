import { addDays, iso, monthKey } from '@/lib/format';
import type { Bill, Card, Category, Holding, IncomeRule, Transaction } from './types';

/**
 * Sample data for the prototype. Dates are generated relative to today so the
 * deployed prototype always shows the last 11 complete months.
 */

// Deterministic pseudo-random so every load shows the same numbers.
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const BASE: [Category, number][] = [
  ['Food & Drink', 640],
  ['Shopping', 430],
  ['Bills', 310],
  ['Groceries', 280],
  ['Entertainment', 240],
  ['Transport', 190],
  ['Health', 90],
];

export const MERCHANTS: Record<string, string[]> = {
  'Food & Drink': ['Kopi & kaya toast', 'Bubble tea', 'Hawker centre lunch', 'Dinner with friends', 'Brunch café', 'Late-night prata'],
  Shopping: ['Online shopping haul', 'Sneaker store', 'Bookshop', 'Phone accessories'],
  Bills: ['Mobile plan', 'Streaming subscription', 'Music subscription', 'Cloud storage'],
  Groceries: ['Supermarket run', 'Wet market', 'Convenience store'],
  Entertainment: ['Cinema tickets', 'Concert tickets', 'Bowling night', 'Game store'],
  Transport: ['MRT & bus', 'Ride home, 1 AM', 'Bike share'],
  Health: ['Pharmacy', 'Gym membership', 'GP visit'],
  Travel: ['Budget airline', 'Hotel booking'],
};

export const CARDS_SEED = (today: Date): Card[] => [
  {
    id: 'miles',
    nickname: 'Miles card',
    issuer: 'Citi',
    network: 'VISA',
    last4: '4521',
    limit: 8000,
    dueDay: iso(addDays(today, 12)),
    minPay: 50,
    colors: ['#3A2A8C', '#7C5CFF'],
    fg: '#FFFFFF',
    reward: { kind: 'miles', amount: 4960, label: 'From statement', expires: iso(addDays(today, 25)), note: '1.2 miles per S$1 locally, 2 overseas' },
  },
  {
    id: 'cashback',
    nickname: 'Cashback card',
    issuer: 'UOB',
    network: 'MASTERCARD',
    last4: '1088',
    limit: 5000,
    dueDay: iso(addDays(today, 18)),
    minPay: 50,
    colors: ['#0E6E73', '#4FD1C5'],
    fg: '#FFFFFF',
    reward: { kind: 'cashback', amount: 38.4, label: 'Estimate', note: '5% on dining and groceries, capped at S$60 a month' },
  },
  {
    id: 'everyday',
    nickname: 'Everyday card',
    issuer: 'DBS/POSB',
    network: 'VISA',
    last4: '7703',
    limit: 6000,
    dueDay: iso(addDays(today, 3)),
    minPay: 70,
    colors: ['#B4541E', '#FF9F5A'],
    fg: '#FFFFFF',
    reward: { kind: 'points', amount: 2340, label: 'Estimate', expires: iso(addDays(today, 200)), note: '1 point per S$1, redeem for vouchers' },
  },
];

export function seedTransactions(today: Date): Transaction[] {
  const r = rng(42);
  const out: Transaction[] = [];
  const cardIds = ['miles', 'cashback', 'everyday'];
  let n = 0;
  for (let back = 11; back >= 1; back--) {
    const first = new Date(today.getFullYear(), today.getMonth() - back, 1);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const mIdx = 11 - back;
    const factor = [0.92, 0.85, 0.95, 1.0, 0.97, 1.08, 1.0, 1.05, 1.12, 0.98, 1.03][mIdx];
    const cats: [Category, number][] = [...BASE];
    if (mIdx === 5) cats.push(['Travel', 980]);
    if (mIdx === 8) cats.push(['Travel', 640]);
    for (const [cat, base] of cats) {
      const total = Math.round(base * factor * (0.9 + r() * 0.2));
      const pieces = cat === 'Travel' ? 2 : 2 + Math.floor(r() * 4);
      const names = MERCHANTS[cat];
      let left = total;
      for (let p = 0; p < pieces; p++) {
        const amt = p === pieces - 1 ? left : Math.round((total / pieces) * (0.6 + r() * 0.8) * 100) / 100;
        left = Math.round((left - amt) * 100) / 100;
        if (amt <= 0) continue;
        const d = new Date(first.getFullYear(), first.getMonth(), 1 + Math.floor(r() * days));
        out.push({
          id: 'seed-' + n++,
          date: iso(d),
          merchant: names[Math.floor(r() * names.length)],
          amount: Math.round(amt * 100) / 100,
          category: cat,
          cardId: cardIds[Math.floor(r() * 3)],
          source: 'statement',
        });
      }
    }
    // Bonuses read from an uploaded bank statement.
    const bonus = { 3: 450, 7: 700, 10: 350 }[mIdx as 3 | 7 | 10];
    if (bonus) {
      out.push({ id: 'seed-' + n++, date: iso(new Date(first.getFullYear(), first.getMonth(), 28)), merchant: 'Bonus', amount: -bonus, category: 'Income', cardId: null, source: 'bank_statement' });
    }
  }
  return out;
}

export function seedIncomeRules(today: Date): IncomeRule[] {
  const start = new Date(today.getFullYear(), today.getMonth() - 11, 25);
  return [{ id: 'salary', label: 'Salary', amount: 4200, monthly: true, startDate: iso(start) }];
}

/** Expand monthly income rules into income transactions for the months that have data. */
export function incomeFromRules(rules: IncomeRule[], months: string[]): Transaction[] {
  const out: Transaction[] = [];
  for (const rule of rules) {
    const startKey = rule.startDate.slice(0, 7);
    const day = rule.startDate.slice(8, 10);
    const targets = rule.monthly ? months.filter((m) => m >= startKey) : [startKey];
    for (const m of targets) {
      out.push({ id: `inc-${rule.id}-${m}`, date: `${m}-${day}`, merchant: rule.label, amount: -rule.amount, category: 'Income', cardId: null, source: 'manual' });
    }
  }
  return out;
}

export const HOLDINGS_SEED: Holding[] = [
  { id: 'h1', symbol: 'VOO', name: 'S&P 500 ETF', type: 'ETF', units: 6, price: 640, cost: 548, asOf: '1:45 PM · delayed' },
  { id: 'h2', symbol: 'ES3', name: 'Singapore STI ETF', type: 'ETF', units: 900, price: 4.1, cost: 3.62, asOf: '1:45 PM · delayed' },
  { id: 'h3', symbol: 'AAPL', name: 'Apple', type: 'Stock', units: 8, price: 310, cost: 236, asOf: '1:45 PM · delayed' },
  { id: 'h4', symbol: 'NVDA', name: 'Nvidia', type: 'Stock', units: 15, price: 230, cost: 162, asOf: '1:45 PM · delayed' },
  { id: 'h5', symbol: 'SSB', name: 'Singapore Savings Bonds', type: 'Bond', units: 1, price: 5000, cost: 5000, asOf: 'Your value · 1 Oct' },
  { id: 'h6', symbol: 'BTC', name: 'Bitcoin', type: 'Crypto', units: 0.04, price: 128000, cost: 92000, asOf: '1:59 PM · CoinGecko' },
  { id: 'h7', symbol: 'REIT', name: 'Property REIT ETF', type: 'Real estate', units: 1200, price: 1.12, cost: 1.18, asOf: '1:45 PM · delayed' },
];

export function seedBills(today: Date, cards: Card[]): Bill[] {
  const everyday = cards.find((c) => c.id === 'everyday')!;
  const miles = cards.find((c) => c.id === 'miles')!;
  const cash = cards.find((c) => c.id === 'cashback')!;
  return [
    { id: 'b1', date: everyday.dueDay, title: `Everyday card ••${everyday.last4}`, amount: 0, kind: 'card' },
    { id: 'b2', date: iso(addDays(today, 7)), title: 'Mobile plan', amount: 30, kind: 'bill' },
    { id: 'b3', date: miles.dueDay, title: `Miles card ••${miles.last4}`, amount: 0, kind: 'card' },
    { id: 'b4', date: cash.dueDay, title: `Cashback card ••${cash.last4}`, amount: 0, kind: 'card' },
    { id: 'b5', date: miles.reward.expires!, title: '4,960 miles expire (Miles card)', amount: 0, kind: 'reward' },
  ];
}

export function monthsWithData(txs: Transaction[]): string[] {
  return Array.from(new Set(txs.filter((t) => t.category !== 'Income').map((t) => monthKey(t.date)))).sort();
}
