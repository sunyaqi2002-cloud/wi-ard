import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, Share } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Btn, Glass, Notice, Pro, Row, Seg, T } from '@/components/ui';
import { useStore } from '@/state/store';
import { C } from '@/theme';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

export default function SettingsScreen() {
  const s = useStore();
  const [msg, setMsg] = useState<string | null>(null);

  const exportData = async () => {
    const json = s.exportJson();
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `wisard-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      await Share.share({ message: json, title: 'Wi$ard export' });
    }
    setMsg('Export ready: every transaction, card, holding and setting, as JSON.');
  };

  return (
    <Screen header={false}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="h1">Settings</T>
        <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" />
        </Pressable>
      </Row>

      <Glass tone="gold">
        <Row>
          <T kind="h2">Plan</T>
          {s.pro && <Pro />}
        </Row>
        <Seg options={[{ key: 'free', label: 'Free' }, { key: 'pro', label: 'Pro' }]} value={s.pro ? 'pro' : 'free'} onChange={(k) => s.setPro(k === 'pro')} activeColor={s.pro ? C.gold : C.violet} />
        <T kind="sub">
          Free covers all core tracking in Singapore (SGD). Pro adds statements that arrive by email, more markets (Malaysia, US, UK), rewards tracking, a risk score and the robo-advisor. Downgrading keeps all your data.
        </T>
        <T kind="small">Prototype only: no payment is taken. Billing will run through RevenueCat (app stores) and Stripe (web).</T>
      </Glass>

      <Glass>
        <T kind="h2">Your data</T>
        <T kind="sub">Wi$ard has read-only access everywhere. Nothing here moves money, pays bills or places trades.</T>
        <Row style={{ flexWrap: 'wrap' }}>
          <Btn label="Export all my data" onPress={exportData} />
          <Btn
            kind="ghost"
            label="Delete all my data"
            onPress={() =>
              confirm('Delete all your data?', 'This removes every transaction, card, holding and setting from this device. It cannot be undone.', () => {
                s.resetAll();
                setMsg('All data deleted. The prototype has reloaded its sample data.');
              })
            }
          />
        </Row>
        {msg && <T style={{ color: C.violetText }}>{msg}</T>}
      </Glass>

      <Glass>
        <T kind="h2">About this prototype</T>
        <Notice>
          Data is sample data stored on this device. Statement reading is simulated; in the full build it runs as a background job with issuer templates, an AI fallback and a check against the statement total. Nothing on the News or Investments tabs is financial advice.
        </Notice>
      </Glass>
    </Screen>
  );
}
