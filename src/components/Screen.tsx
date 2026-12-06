import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { Icon, Logo, LOGO } from '@/components/Icon';
import { Seg } from '@/components/ui';
import { useStore } from '@/state/store';
import { C, F, glassWeb } from '@/theme';

function Orbs() {
  const orb = (id: string, color: string, op: number) => (
    <RadialGradient id={id} cx="50%" cy="50%" r="50%">
      <Stop offset="0" stopColor={color} stopOpacity={op} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 200">
        <Defs>
          {orb('o1', '#7C5CFF', 0.38)}
          {orb('o2', '#2DAADC', 0.24)}
          {orb('o3', '#FF8C5A', 0.14)}
        </Defs>
        <Circle cx="5" cy="5" r="60" fill="url(#o1)" />
        <Circle cx="100" cy="95" r="55" fill="url(#o2)" />
        <Circle cx="40" cy="200" r="50" fill="url(#o3)" />
      </Svg>
    </View>
  );
}

export function Header() {
  const { pro, setPro } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ paddingTop: insets.top + 10, paddingBottom: 10, paddingHorizontal: 18, borderBottomWidth: 1, borderColor: C.line, backgroundColor: 'rgba(7,8,15,0.6)' }, glassWeb]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, maxWidth: 1100, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Logo size={34} />
          <Text style={{ color: C.text, fontFamily: F.brand, fontSize: 24, letterSpacing: -0.3 }}>
            Wi<Text style={{ color: LOGO.gold }}>$</Text>ard
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Seg
            label="Plan preview"
            options={[
              { key: 'free', label: 'Free' },
              { key: 'pro', label: 'Pro' },
            ]}
            value={pro ? 'pro' : 'free'}
            onChange={(k) => setPro(k === 'pro')}
            activeColor={pro ? C.gold : C.violet}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' }}>
            <Icon name="gear" size={20} color={C.soft} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function Screen({ children, header = true }: { children: ReactNode; header?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Orbs />
      {header && <Header />}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 22, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 18 }}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** Two-column on wide screens, stacked on phones. */
export function Cols({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>{children}</View>;
}
export function Col({ children, grow = 1, basis = 340 }: { children: ReactNode; grow?: number; basis?: number }) {
  return <View style={{ flexGrow: grow, flexShrink: 1, flexBasis: basis, minWidth: 0, gap: 18 }}>{children}</View>;
}
