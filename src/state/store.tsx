import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { CARDS_SEED, HOLDINGS_SEED, incomeFromRules, monthsWithData, seedBills, seedIncomeRules, seedTransactions } from '@/data/sample';
import type { Bill, Card, Category, Holding, IncomeRule, Transaction } from '@/data/types';
import { iso, uid } from '@/lib/format';

const KEY = 'wisard:v1';

interface Persisted {
  pro: boolean;
  txs: Transaction[]; // spending + income read from statements
  incomeRules: IncomeRule[];
  holdings: Holding[];
  cards: Card[];
  bills: Bill[];
  paid: Record<string, boolean>;
  savedNews: Record<string, boolean>;
  votes: Record<string, 'up' | 'down' | null>;
  rules: Record<string, Category>; // merchant → category the user taught us
  savedIdeas: Record<string, 'saved' | 'dismissed'>;
}

export interface Draft {
  fileName: string;
  issuer: string;
  method: 'template' | 'ai';
  statementTotal: number;
  rows: Transaction[];
}

function fresh(): Persisted {
  const today = new Date();
  const cards = CARDS_SEED(today);
  return {
    pro: false,
    txs: seedTransactions(today),
    incomeRules: seedIncomeRules(today),
    holdings: HOLDINGS_SEED,
    cards,
    bills: seedBills(today, cards),
    paid: {},
    savedNews: {},
    votes: {},
    rules: {},
    savedIdeas: {},
  };
}

interface Store extends Persisted {
  ready: boolean;
  today: Date;
  allTxs: Transaction[]; // txs + income expanded from rules, with learned categories applied
  months: string[];
  cycle: string; // last closed statement month, YYYY-MM
  draft: Draft | null;
  setPro: (pro: boolean) => void;
  recategorise: (merchant: string, category: Category) => void;
  setDraft: (d: Draft | null) => void;
  commitDraft: () => number;
  addIncome: (rule: Omit<IncomeRule, 'id'>) => void;
  addHolding: (h: Omit<Holding, 'id'>) => void;
  togglePaid: (id: string) => void;
  toggleSavedNews: (id: string) => void;
  vote: (id: string, v: 'up' | 'down') => void;
  setIdea: (id: string, v: 'saved' | 'dismissed' | null) => void;
  exportJson: () => string;
  resetAll: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Persisted>(fresh);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setS({ ...fresh(), ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s, ready]);

  const patch = useCallback((p: Partial<Persisted> | ((prev: Persisted) => Partial<Persisted>)) => {
    setS((prev) => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) }));
  }, []);

  const derived = useMemo(() => {
    const months = monthsWithData(s.txs);
    const applied = s.txs.map((t) => (t.category !== 'Income' && s.rules[t.merchant] ? { ...t, category: s.rules[t.merchant] } : t));
    const todayIso = iso(new Date());
    const allTxs = [...applied, ...incomeFromRules(s.incomeRules, months).filter((t) => t.date <= todayIso)].sort((a, b) => (a.date < b.date ? 1 : -1));
    return { months, allTxs };
  }, [s.txs, s.rules, s.incomeRules]);

  const value: Store = {
    ...s,
    ...derived,
    ready,
    today: new Date(),
    cycle: iso(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).slice(0, 7),
    draft,
    setPro: (pro) => patch({ pro }),
    recategorise: (merchant, category) => patch((p) => ({ rules: { ...p.rules, [merchant]: category } })),
    setDraft,
    commitDraft: () => {
      if (!draft) return 0;
      const rows = draft.rows.map((r) => ({ ...r, id: uid() }));
      patch((p) => ({ txs: [...p.txs, ...rows] }));
      setDraft(null);
      return rows.length;
    },
    addIncome: (rule) => patch((p) => ({ incomeRules: [...p.incomeRules, { ...rule, id: uid() }] })),
    addHolding: (h) => patch((p) => ({ holdings: [...p.holdings, { ...h, id: uid() }] })),
    togglePaid: (id) => patch((p) => ({ paid: { ...p.paid, [id]: !p.paid[id] } })),
    toggleSavedNews: (id) => patch((p) => ({ savedNews: { ...p.savedNews, [id]: !p.savedNews[id] } })),
    vote: (id, v) => patch((p) => ({ votes: { ...p.votes, [id]: p.votes[id] === v ? null : v } })),
    setIdea: (id, v) =>
      patch((p) => {
        const next = { ...p.savedIdeas };
        if (v) next[id] = v;
        else delete next[id];
        return { savedIdeas: next };
      }),
    exportJson: () =>
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          app: 'Wi$ard prototype',
          transactions: derived.allTxs,
          incomeRules: s.incomeRules,
          cards: s.cards,
          holdings: s.holdings,
          categoryRules: s.rules,
          savedNews: Object.keys(s.savedNews).filter((k) => s.savedNews[k]),
        },
        null,
        2,
      ),
    resetAll: () => {
      AsyncStorage.removeItem(KEY).catch(() => {});
      setDraft(null);
      setS(fresh());
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
