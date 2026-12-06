import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Donut, IncomeSpendBars } from '@/components/charts';
import { Icon } from '@/components/Icon';
import { Col, Cols, Screen } from '@/components/Screen';
import { Bar, Btn, Chip, Glass, Pills, Pro, Row, Seg, T } from '@/components/ui';
import { CATEGORIES, ISSUERS, type Category, type Transaction } from '@/data/types';
import { daysBetween, longDate, money, monthLabel, monthLabelFull, parse, shortDate } from '@/lib/format';
import { useStore } from '@/state/store';
import { C, CAT_COLORS, F } from '@/theme';

export default function Home() {
  const s = useStore();
  const { months, allTxs, cards, pro, today } = s;
  const [view, setView] = useState<'month' | 'year'>('month');
  const [m, setM] = useState<string | null>(null);
  const month = m && months.includes(m) ? m : months[months.length - 1];
  const [hovCat, setHovCat] = useState<string | null>(null);
  const [catF, setCatF] = useState<string>('All');
  const [cardF, setCardF] = useState<string>('All');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(30);
  const [copied, setCopied] = useState(false);

  const year = view === 'year';
  const inPeriod = (t: Transaction) => (year ? months.some((mm) => t.date.startsWith(mm)) : t.date.startsWith(month ?? ''));
  const periodTxs = allTxs.filter(inPeriod);
  const income = -periodTxs.filter((t) => t.category === 'Income').reduce((a, t) => a + t.amount, 0);
  const spend = periodTxs.filter((t) => t.category !== 'Income').reduce((a, t) => a + t.amount, 0);
  const net = income - spend;
  const keptPct = income ? Math.round((net / income) * 100) : null;

  const byMonth = useMemo(
    () =>
      months.map((mm) => {
        const tx = allTxs.filter((t) => t.date.startsWith(mm));
        return {
          key: mm,
          label: monthLabel(mm).slice(0, 3),
          income: -tx.filter((t) => t.category === 'Income').reduce((a, t) => a + t.amount, 0),
          spend: tx.filter((t) => t.category !== 'Income').reduce((a, t) => a + t.amount, 0),
        };
      }),
    [months, allTxs],
  );
  const idx = months.indexOf(month ?? '');
  const prevSpend = idx > 0 ? byMonth[idx - 1].spend : null;

  const cats = CATEGORIES.map((c) => ({ name: c, v: periodTxs.filter((t) => t.category === c).reduce((a, t) => a + t.amount, 0) }))
    .filter((c) => c.v > 0)
    .sort((a, b) => b.v - a.v);
  const top = cats[0];
  const hc = cats.find((c) => c.name === hovCat);

  const cardName = (t: Transaction) => {
    const c = cards.find((x) => x.id === t.cardId);
    return c ? `${c.nickname} ••${c.last4}` : t.source === 'statement' ? 'Other card' : 'Bank statement';
  };
  const cardOptions = ['All', ...cards.map((c) => `${c.nickname} ••${c.last4}`), 'Other card', 'Bank statement'];

  const needle = q.trim().toLowerCase();
  const listed = periodTxs.filter((t) => (catF === 'All' || t.category === catF) && (cardF === 'All' || cardName(t) === cardF) && (!needle || t.merchant.toLowerCase().includes(needle)));
  const shown = listed.slice(0, limit);
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const t of shown) {
    const g = groups[groups.length - 1];
    if (g && g.date === t.date) g.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }

  // Due-soon banner: 3 days before and on the due date.
  const dueSoon = cards
    .map((c) => ({ c, days: daysBetween(today, parse(c.dueDay)) }))
    .filter((x) => x.days >= 0 && x.days <= 3 && !s.paid[`due-${x.c.id}`])
    .sort((a, b) => a.days - b.days)[0];
  const cycleSpend = (id: string) => allTxs.filter((t) => t.cardId === id && t.date.startsWith(s.cycle)).reduce((a, t) => a + t.amount, 0);

  const fwd = 'you.k8f2@in.wisard.app';

  return (
    <Screen>
      <View style={{ gap: 12 }}>
        <Row style={{ flexWrap: 'wrap' }}>
          <T kind="sub">Hi there, here is your money at a glance</T>
          <Chip label={pro ? 'Home market: Singapore · SGD · also MY, US, UK' : 'Singapore · SGD'} />
        </Row>
        <T kind="h1">{year ? 'Your last 11 months' : monthLabelFull(month ?? '')}</T>
        <Row style={{ flexWrap: 'wrap' }} gap={10}>
          <Seg
            label="View"
            options={[
              { key: 'month', label: 'Month' },
              { key: 'year', label: 'Year' },
            ]}
            value={view}
            onChange={setView}
          />
          {!year && (
            <Row gap={2} style={{ padding: 3, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.glass }}>
              <Pressable accessibilityLabel="Previous month" disabled={idx <= 0} onPress={() => setM(months[idx - 1])} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center', opacity: idx <= 0 ? 0.3 : 1 }}>
                <Icon name="left" />
              </Pressable>
              <T kind="bold" style={{ minWidth: 84, textAlign: 'center' }}>
                {monthLabel(month ?? '')}
              </T>
              <Pressable accessibilityLabel="Next month" disabled={idx >= months.length - 1} onPress={() => setM(months[idx + 1])} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center', opacity: idx >= months.length - 1 ? 0.3 : 1 }}>
                <Icon name="right" />
              </Pressable>
            </Row>
          )}
        </Row>
      </View>

      {dueSoon && (
        <Pressable onPress={() => router.navigate('/cards')}>
          <Glass tone="orange" pad={14}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <Row style={{ flexShrink: 1 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.orange }} />
                <T style={{ color: C.orangeSoft, flexShrink: 1 }}>
                  <Text style={{ fontFamily: F.bold }}>{dueSoon.days === 0 ? 'Payment due today: ' : `Payment due in ${dueSoon.days} day${dueSoon.days === 1 ? '' : 's'}: `}</Text>
                  {dueSoon.c.nickname} ••{dueSoon.c.last4}, {money(cycleSpend(dueSoon.c.id))} by {longDate(dueSoon.c.dueDay)}
                </T>
              </Row>
              <T kind="bold" style={{ color: '#FFD2AE' }}>
                Open Cards ›
              </T>
            </Row>
          </Glass>
        </Pressable>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Kpi dot={C.blue} label="Income" value={money(income)} note={year ? 'Salary, plus bonuses from bank statements' : 'Salary · repeats monthly'} />
        <Kpi dot={C.orange} label="Spent" value={money(spend)} valueColor={C.orangeText} note={year ? `Avg ${money(spend / Math.max(1, months.length))} a month` : prevSpend === null ? 'First month tracked' : `${spend >= prevSpend ? '▲' : '▼'} ${money(Math.abs(spend - prevSpend))} vs last month`} />
        <View style={{ flexGrow: 1, flexBasis: 160 }}>
          <Glass>
            <T kind="label">Net (income minus spending)</T>
            <T kind="big" style={{ color: C.blueText }}>
              {money(net)}
            </T>
            <Row>
              <View style={{ flex: 1 }}>
                <Bar pct={keptPct ?? 0} color={C.blue} />
              </View>
              <T kind="small">{keptPct === null ? 'No income yet' : `${keptPct}% kept`}</T>
            </Row>
          </Glass>
        </View>
        <View style={{ flexGrow: 1, flexBasis: 160 }}>
          <Glass tone="violet">
            <Row>
              <Icon name="spark" size={16} color={C.violetText} />
              <T kind="label" style={{ color: C.violetText }}>
                Wizard tip
              </T>
            </Row>
            <T style={{ fontFamily: F.semi }}>
              {top
                ? year
                  ? `${top.name} is your biggest habit. Cutting it 10% saves about ${money(top.v * 0.1)} a year.`
                  : `${top.name} took ${Math.round((top.v / (spend || 1)) * 100)}% of your spending this month.`
                : 'Import a statement to get your first tip.'}
            </T>
          </Glass>
        </View>
      </View>

      <Cols>
        <Col grow={2} basis={480}>
          <Glass>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T kind="h2">Income vs spending</T>
              <Row gap={14}>
                <Legend color={C.blue} label="Income" />
                <Legend color={C.orange} label="Spending" />
              </Row>
            </Row>
            <T kind="small">Tap a month to open it.</T>
            <IncomeSpendBars
              data={byMonth}
              selected={year ? null : (month ?? null)}
              onSelect={(k) => {
                setM(k);
                setView('month');
              }}
            />
          </Glass>
        </Col>
        <Col>
          <Glass>
            <T kind="h2">Where it went</T>
            <T kind="small">By category{year ? ', last 11 months' : `, ${monthLabelFull(month ?? '')}`} · tap one to filter</T>
            <Donut
              label={'Spending by category: ' + cats.map((c) => `${c.name} ${money(c.v)}`).join(', ')}
              slices={cats.map((c) => ({ key: c.name, value: c.v, color: CAT_COLORS[c.name] }))}
              active={hovCat}
              onActive={setHovCat}
              centerLabel={hc ? hc.name : 'Total spent'}
              centerValue={money(hc ? hc.v : spend)}
            />
            <View style={{ gap: 2 }}>
              {cats.map((c) => (
                <Pressable
                  key={c.name}
                  onPress={() => setCatF(catF === c.name ? 'All' : c.name)}
                  onHoverIn={() => setHovCat(c.name)}
                  onHoverOut={() => setHovCat(null)}
                  style={{ padding: 8, borderRadius: 10, backgroundColor: catF === c.name || hovCat === c.name ? 'rgba(255,255,255,0.06)' : 'transparent', gap: 6 }}
                >
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row>
                      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: CAT_COLORS[c.name] }} />
                      <T style={{ fontFamily: F.semi, fontSize: 14 }}>{c.name}</T>
                    </Row>
                    <T style={{ fontSize: 14 }}>
                      <Text style={{ fontFamily: F.bold }}>{money(c.v)}</Text>
                      <Text style={{ color: C.sub }}> · {Math.round((c.v / (spend || 1)) * 100)}%</Text>
                    </T>
                  </Row>
                  <Bar pct={(c.v / top.v) * 100} color={CAT_COLORS[c.name]} />
                </Pressable>
              ))}
            </View>
          </Glass>
        </Col>
      </Cols>

      <Cols>
        <Col grow={2} basis={480}>
          <Glass>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T kind="h2">{year ? 'Transactions, last 11 months' : `Transactions in ${monthLabelFull(month ?? '')}`}</T>
              <T kind="small">Auto-sorted · tap a row to change its category</T>
            </Row>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: C.field }}>
              <Icon name="search" size={16} color={C.sub} />
              <TextInput value={q} onChangeText={setQ} placeholder="Search, e.g. bubble tea" placeholderTextColor="#6E7390" style={{ flex: 1, color: C.text, fontFamily: F.body, fontSize: 15, minHeight: 40 }} />
            </View>
            <T kind="label" style={{ fontSize: 12 }}>
              Category
            </T>
            <Pills options={['All', ...CATEGORIES, 'Income']} value={catF} onChange={setCatF} colorFor={(k) => CAT_COLORS[k] ?? C.violet} />
            <T kind="label" style={{ fontSize: 12 }}>
              Card
            </T>
            <Pills options={cardOptions} value={cardF} onChange={setCardF} />
            {listed.length === 0 && <T kind="sub">No transactions match these filters.</T>}
            {groups.map((g) => (
              <View key={g.date} style={{ gap: 2 }}>
                <T kind="small" style={{ fontFamily: F.bold, marginTop: 6, letterSpacing: 0.4 }}>
                  {shortDate(g.date).toUpperCase()}
                </T>
                {g.items.map((t) => (
                  <TxRow key={t.id} t={t} card={cardName(t)} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)} onPick={(c) => s.recategorise(t.merchant, c)} learned={!!s.rules[t.merchant]} />
                ))}
              </View>
            ))}
            {listed.length > limit && <Btn label={`Show ${Math.min(30, listed.length - limit)} more`} onPress={() => setLimit(limit + 30)} />}
          </Glass>
        </Col>

        <Col>
          <Glass>
            <T kind="h2">Add your money without typing</T>
            <T kind="sub">Drop in a statement. Wi$ard reads every line and sorts it into categories, and you check the list before anything is saved.</T>
            <Pressable onPress={() => router.push('/import')} style={({ pressed }) => ({ alignItems: 'center', gap: 8, padding: 22, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(196,184,255,0.4)', backgroundColor: pressed ? 'rgba(165,148,255,0.12)' : 'rgba(165,148,255,0.06)' })}>
              <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,148,255,0.18)' }}>
                <Icon name="upload" size={24} color={C.violetText} />
              </View>
              <T kind="bold">Import card statement PDF</T>
              <T kind="small" style={{ textAlign: 'center' }}>
                {pro ? 'Singapore, Malaysia, US and UK issuers' : ISSUERS.join(', ') + ' (Singapore)'}
              </T>
            </Pressable>
            <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 14, gap: 8 }}>
              <T kind="bold">Income</T>
              <T kind="small">Upload a bank statement to pick up your salary, or type it in once and mark it as monthly.</T>
              <Row style={{ flexWrap: 'wrap' }}>
                <Btn small label="Upload bank statement" onPress={() => router.push({ pathname: '/import', params: { kind: 'bank' } })} />
                <Btn small kind="ghost" label="Enter income by hand" onPress={() => router.push('/income')} />
              </Row>
            </View>
            <T kind="small">PDFs are deleted once your transactions are read.</T>
          </Glass>

          <Glass tone="gold">
            <Row>
              <T kind="h2">Statements arrive on their own</T>
              <Pro />
            </Row>
            {pro ? (
              <>
                <T style={{ color: C.softer, fontSize: 14 }}>Forward your statement emails to your own Wi$ard address. A one-time email filter does it for you, and we tell you when each one is ready to review.</T>
                <Row>
                  <View style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 11, backgroundColor: C.field, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
                    <T kind="bold" style={{ fontSize: 14 }}>
                      {fwd}
                    </T>
                  </View>
                  <Btn
                    small
                    label={copied ? 'Copied' : 'Copy'}
                    onPress={() => {
                      Clipboard.setStringAsync(fwd).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                  />
                </Row>
                <KV k="Direct Gmail connection" v="Closed beta" />
                <T kind="small">Wi$ard only reads statement emails. Turn this off any time in Settings.</T>
              </>
            ) : (
              <>
                <T style={{ color: C.softer, fontSize: 14 }}>Forward statements to your own Wi$ard address and new statements import themselves. No downloading, no uploading.</T>
                <Btn kind="gold" label="Try Pro" onPress={() => s.setPro(true)} />
              </>
            )}
          </Glass>
        </Col>
      </Cols>
    </Screen>
  );
}

function Kpi({ dot, label, value, note, valueColor }: { dot: string; label: string; value: string; note: string; valueColor?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 160 }}>
      <Glass>
        <Row>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
          <T kind="label">{label}</T>
        </Row>
        <T kind="big" style={valueColor ? { color: valueColor } : undefined}>
          {value}
        </T>
        <T kind="small">{note}</T>
      </Glass>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color }} />
      <T kind="small">{label}</T>
    </Row>
  );
}

export function KV({ k, v }: { k: string; v: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T kind="sub">{k}</T>
      <T kind="bold" style={{ fontSize: 14 }}>
        {v}
      </T>
    </Row>
  );
}

function TxRow({ t, card, open, onToggle, onPick, learned }: { t: Transaction; card: string; open: boolean; onToggle: () => void; onPick: (c: Category) => void; learned: boolean }) {
  const col = CAT_COLORS[t.category] ?? C.sub;
  const isIncome = t.category === 'Income';
  return (
    <View style={{ borderRadius: 14, borderWidth: 1, borderColor: open ? 'rgba(255,255,255,0.1)' : 'transparent', backgroundColor: open ? 'rgba(255,255,255,0.05)' : 'transparent' }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={isIncome ? undefined : onToggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: col + '22' }}>
          <Text style={{ color: col, fontFamily: F.heavy, fontSize: 15 }}>{t.merchant.charAt(0)}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T numberOfLines={1} style={{ fontFamily: F.semi }}>
            {t.merchant}
          </T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Chip label={t.category} color={col} />
            <T kind="small">{card}</T>
          </Row>
        </View>
        <T style={{ fontFamily: F.bold, color: isIncome ? C.blueText : C.text, fontVariant: ['tabular-nums'] }}>{isIncome ? '+' + money(-t.amount, true) : '−' + money(t.amount, true)}</T>
      </Pressable>
      {open && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 14, gap: 8 }}>
          <T kind="small" style={{ fontFamily: F.semi }}>
            Move to a different category
          </T>
          <Pills options={[...CATEGORIES]} value={t.category as (typeof CATEGORIES)[number]} onChange={onPick} colorFor={(k) => CAT_COLORS[k]} />
          {learned && (
            <T kind="small" style={{ color: C.violetText }}>
              Got it. Wi$ard will file {t.merchant} under {t.category} from now on.
            </T>
          )}
        </View>
      )}
    </View>
  );
}
