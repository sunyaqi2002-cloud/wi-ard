import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';

import { Ring } from '@/components/charts';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Bar, Chip, Glass, Pro, Row, T } from '@/components/ui';
import type { Card } from '@/data/types';
import { daysBetween, longDate, money, monthLabelFull, parse, shortDate } from '@/lib/format';
import { useStore } from '@/state/store';
import { C, F } from '@/theme';

const dueText = (d: number) => (d < 0 ? `${-d} day${d === -1 ? '' : 's'} ago` : d === 0 ? 'today' : `in ${d} day${d === 1 ? '' : 's'}`);

export default function Cards() {
  const s = useStore();
  const { cards, allTxs, today, pro, paid, cycle } = s;
  const spent = (id: string) => allTxs.filter((t) => t.cardId === id && t.date.startsWith(cycle)).reduce((a, t) => a + t.amount, 0);
  const rows = cards.map((c) => ({ c, spent: spent(c.id), days: daysBetween(today, parse(c.dueDay)), paid: !!paid[`due-${c.id}`] }));
  const owed = rows.filter((r) => !r.paid).reduce((a, r) => a + r.spent, 0);
  const limit = cards.reduce((a, c) => a + c.limit, 0);
  const util = Math.round((rows.reduce((a, r) => a + r.spent, 0) / limit) * 100);
  const next = rows.filter((r) => !r.paid && r.days >= 0).sort((a, b) => a.days - b.days)[0];
  const dueSoon = rows.filter((r) => !r.paid && r.days >= 0 && r.days <= 3);
  const expiring = cards.filter((c) => c.reward.expires && daysBetween(today, parse(c.reward.expires)) <= 30);

  const upcoming = [
    ...rows.map((r) => ({ id: `due-${r.c.id}`, date: r.c.dueDay, title: `${r.c.nickname} ••${r.c.last4}`, amount: r.spent, kind: 'card' as const })),
    ...s.bills.filter((b) => b.kind === 'bill').map((b) => ({ ...b, id: `bill-${b.id}` })),
    ...(pro ? expiring.map((c) => ({ id: `rew-${c.id}`, date: c.reward.expires!, title: `${c.reward.amount.toLocaleString('en-US')} ${c.reward.kind} expire (${c.nickname})`, amount: 0, kind: 'reward' as const })) : []),
  ].sort((a, b) => (a.date < b.date ? -1 : 1));

  const cycleEnd = cycle ? new Date(Number(cycle.slice(0, 4)), Number(cycle.slice(5, 7)), 0) : today;

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <T kind="h1">Your cards</T>
        <T kind="sub">
          Statement cycle: {monthLabelFull(cycle)}, ending {cycleEnd.getDate()} {monthLabelFull(cycle)}
        </T>
      </View>

      {dueSoon.map((r) => (
        <Glass key={r.c.id} tone="orange" pad={14}>
          <Row>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.orange }} />
            <T style={{ color: C.orangeSoft, flex: 1 }}>
              <Text style={{ fontFamily: F.bold }}>Payment due {dueText(r.days)}: </Text>
              {r.c.nickname} ••{r.c.last4}, {money(r.spent)} by {longDate(r.c.dueDay)}
            </T>
          </Row>
        </Glass>
      ))}
      {pro &&
        expiring.map((c) => (
          <Glass key={c.id} tone="gold" pad={14}>
            <T style={{ color: C.goldText }}>
              <Text style={{ fontFamily: F.bold }}>Rewards expiring {dueText(daysBetween(today, parse(c.reward.expires!)))}: </Text>
              {c.reward.amount.toLocaleString('en-US')} {c.reward.kind} on {c.nickname} ••{c.last4}, by {longDate(c.reward.expires!)}
            </T>
          </Glass>
        ))}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <View style={{ flexGrow: 1, flexBasis: 220 }}>
          <Glass>
            <T kind="label">Owed across all cards</T>
            <T kind="big">{money(owed)}</T>
            <T kind="small">Across {rows.filter((r) => !r.paid).length} unpaid statements</T>
          </Glass>
        </View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}>
          <Glass>
            <Row style={{ justifyContent: 'space-between' }}>
              <View>
                <T kind="label">Total credit limit</T>
                <T kind="big">{money(limit)}</T>
                <T kind="small">You’re using {util}% of it</T>
              </View>
              <Ring pct={util} color={util > 50 ? C.orange : util > 30 ? C.gold : C.blue} />
            </Row>
          </Glass>
        </View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}>
          <Glass tone="orange">
            <T kind="label" style={{ color: '#FFD2AE' }}>
              Next payment due
            </T>
            <T kind="big">{next ? shortDate(next.c.dueDay) : 'All paid'}</T>
            <T kind="small" style={{ color: '#FFD2AE' }}>
              {next ? `${next.c.nickname} · ${money(next.spent)} · ${dueText(next.days)}` : 'Nothing due right now'}
            </T>
          </Glass>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        {rows.map((r) => (
          <View key={r.c.id} style={{ flexGrow: 1, flexBasis: 300, maxWidth: 520 }}>
            <CardTile c={r.c} spent={r.spent} days={r.days} pro={pro} />
          </View>
        ))}
      </View>

      <Glass>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <T kind="h2">Coming up</T>
          <T kind="small">Reminders 3 days before and on the due date · tick a bill once you’ve paid it</T>
        </Row>
        {upcoming.map((u) => {
          const done = !!paid[u.id];
          return (
            <Row key={u.id} gap={12} style={{ paddingVertical: 4, opacity: done ? 0.5 : 1 }}>
              {u.kind === 'reward' ? (
                <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="star" color={C.gold} />
                </View>
              ) : (
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Mark ${u.title} as paid`} onPress={() => s.togglePaid(u.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: done ? C.violet : 'rgba(255,255,255,0.3)', backgroundColor: done ? C.violet : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {done && <Icon name="check" size={14} color={C.ink} strokeWidth={3.5} />}
                  </View>
                </Pressable>
              )}
              <T style={{ fontFamily: F.disp, width: 64 }}>{shortDate(u.date)}</T>
              <T style={{ flex: 1, textDecorationLine: done ? 'line-through' : 'none' }}>{u.title}</T>
              {u.amount > 0 && <T style={{ fontFamily: F.bold, fontVariant: ['tabular-nums'] }}>{money(u.amount)}</T>}
            </Row>
          );
        })}
      </Glass>
    </Screen>
  );
}

function CardTile({ c, spent, days, pro }: { c: Card; spent: number; days: number; pro: boolean }) {
  const pct = Math.round((spent / c.limit) * 100);
  const barCol = pct > 50 ? C.orange : pct > 30 ? C.gold : C.blue;
  const note = pct > 50 ? 'High. Keeping it under 30% helps your credit score.' : pct > 30 ? 'Okay. Under 30% is ideal for your credit score.' : 'Healthy. Under 30% of your limit.';
  const rewardText = c.reward.kind === 'cashback' ? money(c.reward.amount, true) : `${c.reward.amount.toLocaleString('en-US')} ${c.reward.kind}`;
  return (
    <Glass pad={16}>
      <View style={{ height: 188, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }} accessibilityRole="image" accessibilityLabel={`${c.nickname}, ${c.issuer}, ending ${c.last4}`}>
        <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 20, justifyContent: 'space-between' }}>
          <View style={{ position: 'absolute', width: 260, height: 260, right: -90, top: -120, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <Text style={{ color: c.fg, fontFamily: F.disp, fontSize: 20 }}>{c.nickname}</Text>
              <Text style={{ color: c.fg, opacity: 0.8, fontFamily: F.body, fontSize: 13 }}>{c.issuer}</Text>
            </View>
            <Text style={{ color: c.fg, fontFamily: F.heavy, fontSize: 13, letterSpacing: 1 }}>{c.network}</Text>
          </Row>
          <View style={{ width: 40, height: 30, borderRadius: 6, backgroundColor: 'rgba(255,220,140,0.85)' }} />
          <Text style={{ color: c.fg, fontFamily: F.semi, fontSize: 18, letterSpacing: 3 }}>•••• •••• •••• {c.last4}</Text>
        </LinearGradient>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="label">Spent this cycle</T>
        <T>
          <Text style={{ fontFamily: F.disp, fontSize: 22 }}>{money(spent)}</Text>
          <Text style={{ color: C.sub }}> / {money(c.limit)}</Text>
        </T>
      </Row>
      <Bar pct={pct} color={barCol} height={8} />
      <T style={{ color: barCol, fontFamily: F.semi, fontSize: 13 }}>
        {pct}% used. {note}
      </T>
      <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.07)', paddingTop: 10 }}>
        <T kind="sub">Payment due</T>
        <T>
          <Text style={{ fontFamily: F.bold }}>{longDate(c.dueDay)}</Text>
          <Text style={{ color: days <= 3 ? C.orange : C.sub, fontFamily: F.bold }}> · {dueText(days)}</Text>
        </T>
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="sub">Minimum to pay</T>
        <T kind="bold">{money(Math.min(spent, Math.max(c.minPay, spent * 0.03)))}</T>
      </Row>
      <T kind="small">Limit and due date read from your statements</T>
      <Glass tone="gold" pad={14}>
        <Row>
          <T kind="label" style={{ color: C.goldText }}>
            Rewards
          </T>
          <Pro />
        </Row>
        {pro ? (
          <>
            <Row style={{ flexWrap: 'wrap' }}>
              <T kind="big" style={{ fontSize: 24 }}>
                {rewardText}
              </T>
              <Chip label={c.reward.label} />
            </Row>
            <T style={{ fontSize: 13, color: C.softer }}>{c.reward.note}</T>
            {c.reward.expires && <T style={{ fontSize: 13, fontFamily: F.bold, color: C.goldText }}>Expires {longDate(c.reward.expires)}</T>}
          </>
        ) : (
          <T style={{ fontSize: 13, color: C.softer }}>See miles and cashback earned, and when they expire.</T>
        )}
      </Glass>
    </Glass>
  );
}
