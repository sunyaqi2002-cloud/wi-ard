import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';

import { C, F, glassWeb, shadow } from '@/theme';

type Tone = 'plain' | 'violet' | 'orange' | 'gold';
const TONES: Record<Tone, { colors: [string, string]; border: string }> = {
  plain: { colors: ['rgba(255,255,255,0.075)', 'rgba(255,255,255,0.028)'], border: C.glassBorder },
  violet: { colors: ['rgba(165,148,255,0.20)', 'rgba(165,148,255,0.05)'], border: 'rgba(196,184,255,0.22)' },
  orange: { colors: ['rgba(255,159,90,0.17)', 'rgba(255,159,90,0.04)'], border: 'rgba(255,178,122,0.25)' },
  gold: { colors: ['rgba(242,193,78,0.13)', 'rgba(242,193,78,0.03)'], border: 'rgba(242,193,78,0.22)' },
};

export function Glass({ children, tone = 'plain', style, pad = 20 }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle>; pad?: number }) {
  const t = TONES[tone];
  return (
    <View style={[{ borderRadius: 22, borderWidth: 1, borderColor: t.border, overflow: 'hidden' }, glassWeb, shadow, style]}>
      <LinearGradient colors={t.colors} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ padding: pad, gap: 12 }}>{children}</View>
    </View>
  );
}

export function T({ children, style, kind = 'body', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; kind?: 'body' | 'sub' | 'small' | 'label' | 'h1' | 'h2' | 'big' | 'bold'; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.base, kindStyles[kind], style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({ base: { color: C.text, fontFamily: F.body, fontSize: 15, lineHeight: 22 } });
const kindStyles = StyleSheet.create({
  body: {},
  bold: { fontFamily: F.bold },
  sub: { color: C.sub, fontSize: 14, lineHeight: 20 },
  small: { color: C.sub, fontSize: 12, lineHeight: 17 },
  label: { color: C.sub, fontSize: 13, fontFamily: F.semi },
  h1: { fontFamily: F.dispHeavy, fontSize: 34, lineHeight: 38, letterSpacing: -0.8 },
  h2: { fontFamily: F.disp, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  big: { fontFamily: F.disp, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
});

export function Btn({ label, onPress, kind = 'plain', icon, small, disabled, style }: { label: string; onPress?: () => void; kind?: 'plain' | 'primary' | 'gold' | 'ghost'; icon?: ReactNode; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const bg = { plain: 'rgba(255,255,255,0.06)', primary: C.violet, gold: C.gold, ghost: 'transparent' }[kind];
  const fg = kind === 'primary' ? C.ink : kind === 'gold' ? C.goldInk : C.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          minHeight: small ? 36 : 44,
          paddingHorizontal: small ? 12 : 18,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: kind === 'primary' || kind === 'gold' ? 'transparent' : 'rgba(255,255,255,0.12)',
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {icon}
      <Text style={{ color: fg, fontFamily: F.bold, fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Seg<K extends string>({ options, value, onChange, activeColor = C.violet, label }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void; activeColor?: string; label?: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 4, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: C.line }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={{ flexGrow: 1, minHeight: 34, minWidth: 52, paddingHorizontal: 10, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? activeColor : 'transparent' }}
          >
            <Text style={{ fontFamily: F.bold, fontSize: 14, color: on ? C.ink : C.sub }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, color, bg, border }: { label: string; color?: string; bg?: string; border?: string }) {
  return (
    <View style={{ paddingHorizontal: 9, paddingVertical: 2, borderRadius: 99, backgroundColor: bg ?? 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: border ?? C.line, alignSelf: 'flex-start' }}>
      <Text style={{ color: color ?? C.softer, fontSize: 12, fontFamily: F.semi }}>{label}</Text>
    </View>
  );
}

export function Pro() {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: C.gold }}>
      <Text style={{ color: C.goldInk, fontSize: 11, fontFamily: F.heavy, letterSpacing: 0.5 }}>PRO</Text>
    </View>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={[{ gap: 4, flexGrow: 1, flexBasis: 140 }, style as StyleProp<ViewStyle>]}>
      <T kind="label" style={{ fontSize: 12 }}>
        {label}
      </T>
      <TextInput
        placeholderTextColor="#6E7390"
        {...props}
        style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: C.field, color: C.text, fontFamily: F.body, fontSize: 15 }}
      />
    </View>
  );
}

/** Horizontal pill selector, used in place of <select> so it works the same on every platform. */
export function Pills<K extends string>({ options, value, onChange, colorFor }: { options: K[]; value: K; onChange: (k: K) => void; colorFor?: (k: K) => string }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map((o) => {
        const on = o === value;
        const col = colorFor?.(o) ?? C.violet;
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o)}
            style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', borderWidth: 1, borderColor: on ? 'transparent' : 'rgba(255,255,255,0.12)', backgroundColor: on ? col : 'rgba(255,255,255,0.05)' }}
          >
            <Text style={{ fontFamily: F.bold, fontSize: 13, color: on ? C.ink : C.softer }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Bar({ pct, color, height = 6 }: { pct: number; color: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.max(0, Math.min(100, pct))}%`, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <View style={{ padding: 12, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
      <T kind="small" style={{ color: C.soft }}>
        {children}
      </T>
    </View>
  );
}
