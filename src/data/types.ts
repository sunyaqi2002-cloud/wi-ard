export const CATEGORIES = [
  'Food & Drink',
  'Groceries',
  'Transport',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Travel',
] as const;
// Open decision (handover #2): the spec lists 9 categories, the data model 10 with "Education".
// Add 'Education' here once that is settled (task T011).

export type Category = (typeof CATEGORIES)[number] | 'Income';

export type Source = 'statement' | 'bank_statement' | 'manual' | 'email';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  amount: number; // positive = money out, negative = money in
  category: Category;
  cardId: string | null; // null for income / bank statement
  source: Source;
}

export interface Card {
  id: string;
  nickname: string;
  issuer: string;
  network: 'VISA' | 'MASTERCARD' | 'AMEX';
  last4: string;
  limit: number;
  dueDay: string; // YYYY-MM-DD
  minPay: number;
  colors: [string, string];
  fg: string;
  reward: { kind: 'miles' | 'cashback' | 'points'; amount: number; label: 'Estimate' | 'From statement'; expires?: string; note: string };
}

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  type: 'Stock' | 'ETF' | 'Bond' | 'Crypto' | 'Real estate';
  units: number;
  price: number; // latest price, SGD
  cost: number; // average price paid, SGD
  asOf: string;
  byUser?: boolean;
}

export interface Bill {
  id: string;
  date: string;
  title: string;
  amount: number;
  kind: 'card' | 'bill' | 'reward';
}

export interface IncomeRule {
  id: string;
  label: string;
  amount: number;
  monthly: boolean;
  startDate: string;
}

export const ISSUERS = ['DBS/POSB', 'OCBC', 'UOB', 'Citi', 'HSBC', 'Standard Chartered', 'AMEX'] as const;
export type Issuer = (typeof ISSUERS)[number];
