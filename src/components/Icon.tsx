import Svg, { Circle, Defs, Line, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import LOGO from './logo.json';
import { WAND } from './logoGeometry';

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

export { LOGO };

/** App mark: an Almarai S on a dark-to-light purple tile with a slim gold wand woven through it
 *  (under the bottom curve, over the spine and top curve), each crossing separated by a small gap. */
export function Logo({ size = 34 }: { size?: number }) {
  const { gradient: g, wand: w } = LOGO;
  const { under, over, tip, gap } = WAND;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Wi$ard">
      <Defs>
        <LinearGradient id="logoTile" gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
          {g.stops.map(([o, c]) => (
            <Stop key={String(o)} offset={Number(o)} stopColor={String(c)} />
          ))}
        </LinearGradient>
        {/* where the wand passes over the S, cut a gap out of the S */}
        <Mask id="logoSCut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <Rect width="64" height="64" fill="#FFFFFF" />
          <Line x1={over.a.x} y1={over.a.y} x2={over.b.x} y2={over.b.y} stroke="#000000" strokeWidth={gap} strokeLinecap="round" />
        </Mask>
        {/* where the S passes over the wand, cut a gap out of the wand */}
        <Mask id="logoWandCut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <Rect width="64" height="64" fill="#FFFFFF" />
          <Path d={LOGO.s} fill="#000000" stroke="#000000" strokeWidth={w.halo * 2} strokeLinejoin="round" />
        </Mask>
      </Defs>
      <Rect width="64" height="64" rx="16" fill="url(#logoTile)" />
      <Path d={LOGO.s} fill={LOGO.sColor} mask="url(#logoSCut)" />
      <Line x1={under.a.x} y1={under.a.y} x2={under.b.x} y2={under.b.y} stroke={w.color} strokeWidth={w.width} strokeLinecap="round" mask="url(#logoWandCut)" />
      <Line x1={over.a.x} y1={over.a.y} x2={over.b.x} y2={over.b.y} stroke={w.color} strokeWidth={w.width} strokeLinecap="round" />
      <Line x1={tip.a.x} y1={tip.a.y} x2={tip.b.x} y2={tip.b.y} stroke={w.tipColor} strokeWidth={w.width} strokeLinecap="round" />
    </Svg>
  );
}
