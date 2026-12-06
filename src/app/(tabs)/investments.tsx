import { useState } from 'react';
import { Text, View } from 'react-native';

import { Donut, Gauge, LineChart } from '@/components/charts';
import { Col, Cols, Screen } from '@/components/Screen';
import { Btn, Field, Glass, Notice, Pills, Pro, Row, Seg, T } from '@/components/ui';
import { rng } from '@/data/sample';
import type { Holding } from '@/data/types';
import { iso, money, MONTHS } from '@/lib/format';
import { useStore } from '@/state/store';
import { C, F } from '@/theme';

const TCOL: Record<Holding['type'], string> = { Stock: '#A594FF', ETF: '#6CB6FF', Bond: '#7FE0D2', Crypto: '#FF9F5A', 'Real estate': '#F2C14E' };
const TYPE_LABEL: Record<Holding['type'], string> = { Stock: 'Stocks', ETF: 'Funds (ETFs)', Bond: 'Bonds', Crypto: 'Crypto', 'Real estate': 'Real estate' };
const RANGES = { '1D': { n: 26, drift: 0.004, vol: 0.002 }, '1M': { n: 30, drift: 0.03, vol: 0.01 }, '1Y': { n: 52, drift: 0.18, vol: 0.025 }, All: { n: 60, drift: 0.32, vol: 0.03 } } as const;
type Range = keyof typeof RANGES;
type SortKey = 'Value' | 'Gain' | 'Name' | 'Type';

const GOALS = ['Grow my money over 5+ years', 'Save for a home', 'Keep my money safe'] as const;
type Goal = (typeof GOALS)[number];
type Tol = 'Low' | 'Medium' | 'High';

const IDEAS: Record<Goal, { t: string; why: string; trade: string }[]> = {
  'Grow my money over 5+ years': [
    { t: 'Spread money across many companies at once', why: 'Broad index funds hold hundreds of companies, so one bad company barely moves the total.', trade: 'You get the market average, never more. Values still fall in bad years.' },
    { t: 'Invest a fixed amount every month', why: 'Putting in the same amount on a schedule means you buy more when prices are low and less when they are high.', trade: 'In a rising market, investing a lump sum early would have done better.' },
    { t: 'Keep an emergency fund outside your investments', why: 'Three to six months of spending in cash means you never have to sell investments in a bad month.', trade: 'Cash earns less than investments over long periods.' },
  ],
  'Save for a home': [
    { t: 'Match the investment to when you need the money', why: 'Money needed within 3 years is usually kept in low-swing places such as savings, fixed deposits or government bonds.', trade: 'Safer places grow slowly and may not keep up with house prices.' },
    { t: 'Automate a monthly transfer to a separate account', why: 'A transfer on payday makes saving the default instead of a decision.', trade: 'Less cash for day-to-day spending; you may need to trim a category.' },
    { t: 'Learn how housing grants and CPF work for first-time buyers', why: 'Grants and CPF rules can change how much cash you need up front.', trade: 'Rules have conditions on income, age and flat type; check the official sources.' },
  ],
  'Keep my money safe': [
    { t: 'Use government-backed savings products', why: 'Products backed by the government carry very little risk of losing what you put in.', trade: 'Returns are modest and can trail inflation.' },
    { t: 'Ladder fixed deposits', why: 'Splitting cash into deposits that end at different times keeps some money always close to available.', trade: 'More to keep track of, and rates can drop by the time each one renews.' },
    { t: 'Check deposit insurance limits', why: 'Deposit insurance covers bank deposits up to a limit per bank.', trade: 'Spreading across banks means more accounts to manage.' },
  ],
};

function portfolioSeries(range: Range, total: number) {
  const { n, drift, vol } = RANGES[range];
  const r = rng(range.length * 97 + 13);
  const pts: number[] = [total];
  for (let i = 1; i < n; i++) pts.unshift(pts[0] / (1 + drift / n + (r() - 0.5) * vol * 2));
  return pts;
}

export default function Investments() {
  const s = useStore();
  const [range, setRange] = useState<Range>('1Y');
  const [sort, setSort] = useState<SortKey>('Value');
  const [hovA, setHovA] = useState<string | null>(null);
  const [goal, setGoal] = useState<Goal>(GOALS[0]);
  const [tol, setTol] = useState<Tol>('Medium');
  const [form, setForm] = useState({ sym: '', type: 'Stock' as Holding['type'], qty: '', cost: '', date: iso(s.today) });
  const [added, setAdded] = useState('');

  const rows = s.holdings.map((h) => ({ ...h, v: h.units * h.price, g: (h.price - h.cost) * h.units, pc: h.cost ? (h.price / h.cost - 1) * 100 : 0 }));
  const total = rows.reduce((a, r) => a + r.v, 0);
  const totGain = rows.reduce((a, r) => a + r.g, 0);
  const sorted = [...rows].sort((a, b) => (sort === 'Value' ? b.v - a.v : sort === 'Gain' ? b.g - a.g : sort === 'Name' ? a.symbol.localeCompare(b.symbol) : a.type.localeCompare(b.type)));

  const series = portfolioSeries(range, total);
  const labels = series.map((_, i) => {
    const back = series.length - 1 - i;
    if (range === '1D') return `${9 + Math.floor((i * 8) / series.length)}:${String((i * 17) % 60).padStart(2, '0')}`;
    const d = new Date(s.today);
    if (range === '1M') d.setDate(d.getDate() - back);
    else if (range === '1Y') d.setDate(d.getDate() - back * 7);
    else d.setMonth(d.getMonth() - back);
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  });
  const chg = total - series[0];
  const chgCol = chg >= 0 ? C.blueText : C.orangeText;

  const alloc = (Object.keys(TCOL) as Holding['type'][])
    .map((t) => ({ key: t, value: rows.filter((r) => r.type === t).reduce((a, r) => a + r.v, 0), color: TCOL[t] }))
    .filter((a) => a.value > 0);
  const ha = alloc.find((a) => a.key === hovA);

  // Pro risk score: weighted by asset type, nudged up for concentration.
  const W: Record<Holding['type'], number> = { Bond: 1, 'Real estate': 3, ETF: 2.5, Stock: 4, Crypto: 5 };
  const largest = rows.reduce((m, r) => (r.v > m.v ? r : m), rows[0]);
  const conc = largest ? largest.v / total : 0;
  const raw = rows.reduce((a, r) => a + W[r.type] * (r.v / total), 0) + (conc > 0.3 ? 0.5 : 0);
  const risk = Math.max(1, Math.min(5, Math.round(raw)));
  const pct = (t: Holding['type']) => Math.round(((alloc.find((a) => a.key === t)?.value ?? 0) / total) * 100);
  const factors = [
    `${pct('Stock') + pct('Crypto')}% is in single stocks and crypto, which swing the most.`,
    `${pct('ETF')}% is in funds that spread money across many companies.`,
    `${pct('Bond')}% is in bonds, which steady things when markets fall.`,
    conc > 0.3 ? `Your largest holding, ${largest.name}, is ${Math.round(conc * 100)}% of the total.` : `No single holding is more than 30% of the total.`,
  ];

  const addHolding = () => {
    const units = Number(form.qty);
    const cost = Number(form.cost);
    if (!form.sym.trim() || !(units > 0) || !(cost > 0)) {
      setAdded('Add a ticker or name, the number of units and the price you paid.');
      return;
    }
    const sym = form.sym.trim().toUpperCase();
    s.addHolding({ symbol: sym.slice(0, 6), name: 'Added by you', type: form.type, units, price: cost, cost, asOf: `Your price · ${form.date}` });
    setForm({ ...form, sym: '', qty: '', cost: '' });
    setAdded(`Added ${units} × ${sym}. Live prices start once the market data provider is connected.`);
  };

  return (
    <Screen>
      <Cols>
        <Col grow={2} basis={480}>
          <Glass>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <View>
                <T kind="label">Your portfolio</T>
                <T kind="big" style={{ fontSize: 40, lineHeight: 46 }}>
                  {money(total)}
                </T>
                <T style={{ color: chgCol, fontFamily: F.bold }}>
                  {chg >= 0 ? '▲ +' : '▼ '}
                  {money(chg)} <Text style={{ color: C.sub, fontFamily: F.medium }}>{range === 'All' ? 'since you started' : `past ${range}`}</Text>
                </T>
                <T kind="sub">
                  Total gain since you bought: <Text style={{ color: totGain >= 0 ? C.blueText : C.orangeText, fontFamily: F.bold }}>{money(totGain)}</Text>
                </T>
              </View>
              <Seg label="Time range" options={(Object.keys(RANGES) as Range[]).map((k) => ({ key: k, label: k }))} value={range} onChange={setRange} />
            </Row>
            <LineChart points={series} color={chgCol} format={(n) => money(n)} labels={labels} />
            <T kind="small">Sample prices. Drag along the chart to read any point. Listed prices are delayed up to 15 minutes; each shows when it was last updated.</T>
          </Glass>
        </Col>
        <Col>
          <Glass>
            <T kind="h2">What you own</T>
            <Donut label="Allocation by type" slices={alloc} active={hovA} onActive={setHovA} centerLabel={ha ? TYPE_LABEL[ha.key as Holding['type']] : 'Total'} centerValue={ha ? `${Math.round((ha.value / total) * 100)}%` : money(total)} />
            {alloc.map((a) => (
              <Row key={a.key} style={{ justifyContent: 'space-between', padding: 6, borderRadius: 10, backgroundColor: hovA === a.key ? 'rgba(255,255,255,0.06)' : 'transparent' }}>
                <Row>
                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: a.color }} />
                  <T>{TYPE_LABEL[a.key as Holding['type']]}</T>
                </Row>
                <T style={{ fontVariant: ['tabular-nums'] }}>
                  <Text style={{ fontFamily: F.bold }}>{Math.round((a.value / total) * 100)}%</Text>
                  <Text style={{ color: C.sub }}> · {money(a.value)}</Text>
                </T>
              </Row>
            ))}
          </Glass>
        </Col>
      </Cols>

      <Glass>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <T kind="h2">Holdings</T>
          <Row>
            <T kind="small">Sort by</T>
            <Pills options={['Value', 'Gain', 'Name', 'Type'] as SortKey[]} value={sort} onChange={setSort} />
          </Row>
        </Row>
        {sorted.map((h) => (
          <View key={h.id} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
            <View style={{ width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: TCOL[h.type] + '24' }}>
              <Text style={{ color: TCOL[h.type], fontFamily: F.heavy, fontSize: 11 }}>{h.symbol.slice(0, 4)}</Text>
            </View>
            <View style={{ flexGrow: 1, flexBasis: 140 }}>
              <T kind="bold">{h.symbol}</T>
              <T kind="small">
                {h.name} · {h.type} · {h.units.toLocaleString('en-US')} units
              </T>
            </View>
            <View style={{ alignItems: 'flex-end', minWidth: 110 }}>
              <T style={{ fontVariant: ['tabular-nums'] }}>S${h.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}</T>
              <T kind="small">{h.asOf}</T>
            </View>
            <View style={{ alignItems: 'flex-end', minWidth: 130 }}>
              <T kind="bold" style={{ fontVariant: ['tabular-nums'] }}>
                {money(h.v)}
              </T>
              <View style={{ paddingHorizontal: 8, paddingVertical: 1, borderRadius: 99, backgroundColor: h.g >= 0 ? 'rgba(108,182,255,0.12)' : 'rgba(255,159,90,0.12)' }}>
                <Text style={{ color: h.g >= 0 ? C.blueText : C.orangeText, fontFamily: F.bold, fontSize: 12 }}>
                  {h.g >= 0 ? '▲ +' : '▼ '}
                  {money(h.g)} ({Math.abs(h.pc).toFixed(1)}%)
                </Text>
              </View>
            </View>
          </View>
        ))}
        <View style={{ padding: 14, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', gap: 10 }}>
          <T kind="bold">Add a holding</T>
          <Row style={{ flexWrap: 'wrap', alignItems: 'flex-end' }} gap={10}>
            <Field label="Ticker or name" placeholder="e.g. D05.SI" value={form.sym} onChangeText={(v) => setForm({ ...form, sym: v })} />
            <Field label="Units" keyboardType="decimal-pad" value={form.qty} onChangeText={(v) => setForm({ ...form, qty: v })} />
            <Field label="Price paid (S$)" keyboardType="decimal-pad" value={form.cost} onChangeText={(v) => setForm({ ...form, cost: v })} />
            <Field label="Date bought" value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} />
          </Row>
          <Pills options={Object.keys(TCOL) as Holding['type'][]} value={form.type} onChange={(t) => setForm({ ...form, type: t })} colorFor={(t) => TCOL[t]} />
          <Row>
            <Btn kind="primary" label="Add holding" onPress={addHolding} />
          </Row>
          {!!added && <T style={{ color: C.violetText, fontSize: 13 }}>{added}</T>}
        </View>
      </Glass>

      <Cols>
        <Col>
          <Glass tone="gold">
            <Row>
              <T kind="h2">How risky is this?</T>
              <Pro />
            </Row>
            {s.pro ? (
              <>
                <Gauge score={risk} />
                <T style={{ textAlign: 'center' }}>
                  <Text style={{ fontFamily: F.disp, fontSize: 40 }}>{risk}</Text>
                  <Text style={{ color: C.sub }}> / 5 · {['Very steady', 'Steady', 'Balanced', 'Bumpy', 'Very bumpy'][risk - 1]}</Text>
                </T>
                <T kind="bold" style={{ color: C.softer, fontSize: 14 }}>
                  What drives it
                </T>
                {factors.map((x) => (
                  <View key={x} style={{ padding: 10, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
                    <T style={{ fontSize: 14, color: C.softer }}>{x}</T>
                  </View>
                ))}
                <T kind="small">General information, not financial advice. Worked out only from the holdings on this page.</T>
              </>
            ) : (
              <>
                <T style={{ color: C.softer }}>See a simple 1 to 5 risk score and the plain-English reasons behind it.</T>
                <Btn kind="gold" label="Try Pro" onPress={() => s.setPro(true)} />
              </>
            )}
          </Glass>
        </Col>
        <Col grow={2} basis={480}>
          <Glass tone="gold">
            <Row>
              <T kind="h2">Robo-advisor</T>
              <Pro />
            </Row>
            <T kind="sub">General ideas to learn from. It never names a stock or fund to buy or sell, and nothing happens in Wi$ard. You decide and act on your own.</T>
            {s.pro ? (
              <>
                <T kind="label">Your goal</T>
                <Pills options={[...GOALS]} value={goal} onChange={setGoal} />
                <T kind="label">How much ups and downs can you take?</T>
                <Seg options={(['Low', 'Medium', 'High'] as Tol[]).map((k) => ({ key: k, label: k }))} value={tol} onChange={setTol} />
                {IDEAS[goal].map((i, n) => {
                  const id = `${goal}|${n}`;
                  const st = s.savedIdeas[id];
                  return (
                    <View key={id} style={{ padding: 16, borderRadius: 16, gap: 6, borderWidth: 1, borderColor: C.line, backgroundColor: st === 'saved' ? 'rgba(165,148,255,0.12)' : 'rgba(255,255,255,0.04)', opacity: st === 'dismissed' ? 0.55 : 1 }}>
                      <Row>
                        <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,148,255,0.22)' }}>
                          <Text style={{ color: '#E2DBFF', fontFamily: F.heavy }}>{n + 1}</Text>
                        </View>
                        <T kind="bold" style={{ flex: 1 }}>
                          {i.t}
                        </T>
                      </Row>
                      <T style={{ color: C.soft, fontSize: 14 }}>{i.why}</T>
                      <T kind="small">
                        <Text style={{ color: C.softer, fontFamily: F.bold }}>Trade-off: </Text>
                        {i.trade}
                        {n === 0 && tol === 'Low' ? ' With a low tolerance for swings, a larger share in steadier assets is a common approach.' : ''}
                        {n === 0 && tol === 'High' ? ' A high tolerance means you accept bigger drops in exchange for growth over time.' : ''}
                      </T>
                      {st ? (
                        <Row>
                          <T style={{ color: C.violetText, fontFamily: F.bold, fontSize: 14 }}>{st === 'saved' ? 'Saved to your ideas' : 'Hidden'}</T>
                          <Btn small kind="ghost" label="Undo" onPress={() => s.setIdea(id, null)} />
                        </Row>
                      ) : (
                        <Row>
                          <Btn small kind="primary" label="Save this idea" onPress={() => s.setIdea(id, 'saved')} />
                          <Btn small kind="ghost" label="Not for me" onPress={() => s.setIdea(id, 'dismissed')} />
                        </Row>
                      )}
                    </View>
                  );
                })}
                <Notice>General information, not financial advice. It does not consider your full situation and does not recommend any specific product. For advice, speak to a licensed financial adviser.</Notice>
              </>
            ) : (
              <>
                <T style={{ color: C.softer }}>Learn the general approaches that fit your goal and how much risk you are comfortable with, with the trade-offs of each. You always make the final call.</T>
                <Btn kind="gold" label="Try Pro" onPress={() => s.setPro(true)} />
              </>
            )}
          </Glass>
        </Col>
      </Cols>
    </Screen>
  );
}
