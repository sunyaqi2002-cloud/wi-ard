import { useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { T } from '@/components/ui';
import { C, F } from '@/theme';

export interface Slice {
  key: string;
  value: number;
  color: string;
}

export function Donut({ slices, size = 168, active, onActive, centerLabel, centerValue, label }: { slices: Slice[]; size?: number; active?: string | null; onActive?: (k: string | null) => void; centerLabel: string; centerValue: string; label: string }) {
  const r = 60;
  const circ = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const offsets = slices.map((_, i) => slices.slice(0, i).reduce((a, x) => a + (x.value / total) * circ, 0));
  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }} accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={size} height={size} viewBox="0 0 160 160" style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={80} cy={80} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={18} />
        {slices.map((s, i) => {
          const len = (s.value / total) * circ;
          const gap = slices.length > 1 ? 3 : 0;
          return (
            <Circle
              key={s.key}
              cx={80}
              cy={80}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={active === s.key ? 24 : 18}
              strokeDasharray={`${Math.max(0, len - gap)} ${circ}`}
              strokeDashoffset={-offsets[i]}
              opacity={active && active !== s.key ? 0.3 : 1}
              onPress={() => onActive?.(active === s.key ? null : s.key)}
            />
          );
        })}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <T kind="small" style={{ fontFamily: F.semi, maxWidth: 100, textAlign: 'center' }}>
          {centerLabel}
        </T>
        <T kind="big" style={{ fontSize: 22 }}>
          {centerValue}
        </T>
      </View>
    </View>
  );
}

export function IncomeSpendBars({ data, selected, onSelect }: { data: { key: string; label: string; income: number; spend: number }[]; selected: string | null; onSelect: (k: string) => void }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.income, d.spend)));
  const H = 180;
  return (
    <View>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
        {data.map((d) => {
          const on = d.key === selected || selected === null;
          return (
            <Pressable
              key={d.key}
              accessibilityRole="button"
              accessibilityLabel={`${d.label}: income ${Math.round(d.income)}, spent ${Math.round(d.spend)}`}
              onPress={() => onSelect(d.key)}
              style={{ flex: 1, height: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, borderRadius: 8, opacity: on ? 1 : 0.42, backgroundColor: d.key === selected ? 'rgba(165,148,255,0.10)' : 'transparent' }}
            >
              <View style={{ width: '38%', maxWidth: 16, height: (d.income / max) * (H - 8), backgroundColor: C.blue, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
              <View style={{ width: '38%', maxWidth: 16, height: (d.spend / max) * (H - 8), backgroundColor: C.orange, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
        {data.map((d) => (
          <Text key={d.key} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontFamily: F.semi, color: d.key === selected ? C.text : C.sub }}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Line chart with scrubbing: drag or hover to read any point. */
export function LineChart({ points, color, format, labels }: { points: number[]; color: string; format: (n: number) => string; labels: string[] }) {
  const [w, setW] = useState(0);
  const [hi, setHi] = useState<number | null>(null);
  const H = 180;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, H - 10 - ((p - min) / span) * (H - 30)] as const);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${w} ${H} L0 ${H} Z`;
  const pick = (x: number) => setHi(Math.max(0, Math.min(points.length - 1, Math.round((x / (w || 1)) * (points.length - 1)))));
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={{ height: H }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      onResponderRelease={() => setHi(null)}
      onPointerMove={(e) => pick(e.nativeEvent.offsetX)}
      onPointerLeave={() => setHi(null)}
    >
      {w > 0 && (
        <Svg width={w} height={H} pointerEvents="none">
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.35} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <Line key={f} x1={0} x2={w} y1={H * f} y2={H * f} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
          ))}
          <Path d={area} fill="url(#area)" />
          <Path d={line} fill="none" stroke={color} strokeWidth={2.5} />
          {hi !== null && (
            <>
              <Line x1={xy[hi][0]} x2={xy[hi][0]} y1={0} y2={H} stroke="rgba(255,255,255,0.25)" />
              <Circle cx={xy[hi][0]} cy={xy[hi][1]} r={6} fill="#FFFFFF" stroke={color} strokeWidth={3} />
            </>
          )}
        </Svg>
      )}
      {hi !== null && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: Math.min(Math.max(xy[hi][0] - 70, 0), Math.max(0, w - 140)), width: 140, padding: 8, borderRadius: 12, backgroundColor: 'rgba(20,22,40,0.9)', borderWidth: 1, borderColor: C.line }}>
          <T kind="small">{labels[hi]}</T>
          <T kind="bold">{format(points[hi])}</T>
        </View>
      )}
    </View>
  );
}

export function Gauge({ score }: { score: number }) {
  const pct = (score / 5) * 100;
  const deg = -90 + (score / 5) * 180;
  return (
    <Svg width={240} height={136} viewBox="0 0 240 136" style={{ alignSelf: 'center' }}>
      <Defs>
        <LinearGradient id="rg" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#6CB6FF" />
          <Stop offset="0.5" stopColor="#A594FF" />
          <Stop offset="1" stopColor="#FF9F5A" />
        </LinearGradient>
      </Defs>
      <Path d="M20 120 A100 100 0 0 1 220 120" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={16} strokeLinecap="round" />
      <Path d="M20 120 A100 100 0 0 1 220 120" fill="none" stroke="url(#rg)" strokeWidth={16} strokeLinecap="round" strokeDasharray={`${(pct / 100) * 314.2} 400`} />
      <Line x1={120} y1={120} x2={120 + 82 * Math.sin((deg * Math.PI) / 180)} y2={120 - 82 * Math.cos((deg * Math.PI) / 180)} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={120} cy={120} r={8} fill="#FFFFFF" />
    </Svg>
  );
}

export function Ring({ pct, color, size = 64 }: { pct: number; color: string; size?: number }) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={32} cy={32} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={7} />
      <Circle cx={32} cy={32} r={r} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${(Math.min(100, pct) / 100) * circ} ${circ}`} />
    </Svg>
  );
}
