import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Btn, Field, Glass, Row, Seg, T } from '@/components/ui';
import { iso, money } from '@/lib/format';
import { useStore } from '@/state/store';

export default function IncomeScreen() {
  const s = useStore();
  const [label, setLabel] = useState('Part-time job');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(iso(s.today));
  const [repeat, setRepeat] = useState<'monthly' | 'once'>('monthly');
  const value = Number(amount.replace(/[^0-9.]/g, ''));
  const valid = value > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date) && label.trim().length > 0;

  return (
    <Screen header={false}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="h1">Enter income</T>
        <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" />
        </Pressable>
      </Row>
      <Glass>
        <T kind="sub">Type it in once. If it repeats, Wi$ard adds it every month for you.</T>
        <Field label="What is it?" value={label} onChangeText={setLabel} />
        <Row style={{ flexWrap: 'wrap', alignItems: 'flex-end' }} gap={10}>
          <Field label="Amount (S$)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="e.g. 800" />
          <Field label="Date received (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        </Row>
        <T kind="label">How often?</T>
        <Seg options={[{ key: 'monthly', label: 'Every month' }, { key: 'once', label: 'Just once' }]} value={repeat} onChange={setRepeat} />
        {s.incomeRules.length > 0 && (
          <T kind="small">Already set up: {s.incomeRules.map((r) => `${r.label} ${money(r.amount)}${r.monthly ? ' monthly' : ''}`).join(' · ')}</T>
        )}
        <Btn
          kind="primary"
          disabled={!valid}
          label="Save income"
          onPress={() => {
            s.addIncome({ label: label.trim(), amount: value, monthly: repeat === 'monthly', startDate: date });
            router.back();
          }}
        />
      </Glass>
    </Screen>
  );
}
