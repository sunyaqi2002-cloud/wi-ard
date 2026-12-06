import Svg, { Path, Rect, Circle, Text as SvgText, Defs, LinearGradient, Stop, G } from 'react-native-svg';

const PATHS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  invest: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  cards: 'M3 6h18v12H3zM3 10h18M7 15h4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  spark: 'M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  thumb: 'M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 1H7',
  check: 'M5 12l5 5 9-10',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  file: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, color = '#F1F2F8', fill = 'none', strokeWidth = 2, rotate }: { name: IconName; size?: number; color?: string; fill?: string; strokeWidth?: number; rotate?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={rotate ? { transform: [{ rotate: `${rotate}deg` }] } : undefined}>
      <Path d={PATHS[name]} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill={fill} />
    </Svg>
  );
}

/** App mark: gold serif S on a midnight-violet tile, an ivory wand forming the $ stroke, sparkles at the tip. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2A1D63" />
          <Stop offset="1" stopColor="#120B2E" />
        </LinearGradient>
        <LinearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#E0A82E" />
        </LinearGradient>
      </Defs>
      <Rect width="64" height="64" rx="16" fill="url(#tile)" />
      <SvgText x="32" y="48" textAnchor="middle" fontSize="44" fontWeight="700" fontFamily="CormorantGaramond_700Bold, Georgia, serif" fill="url(#gold)">
        S
      </SvgText>
      <Path d="M24 54 L40 10" stroke="#FFF6E0" strokeWidth="3.2" strokeLinecap="round" />
      <G fill="#FFF6E0">
        <Path d="M42 5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" />
        <Circle cx="48" cy="13" r="1.3" />
        <Circle cx="36" cy="6" r="1" />
      </G>
    </Svg>
  );
}
