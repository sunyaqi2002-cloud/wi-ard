import { Platform, type ViewStyle } from 'react-native';

export const C = {
  bg: '#07080F',
  text: '#F1F2F8',
  sub: '#AEB3C8',
  soft: '#C9CDDD',
  softer: '#D9DCEA',
  violet: '#A594FF',
  violetHi: '#C4B8FF',
  violetText: '#D8D0FF',
  ink: '#0B0920',
  gold: '#F2C14E',
  goldText: '#F7DD94',
  goldInk: '#1A1300',
  orange: '#FF9F5A',
  orangeText: '#FFC29A',
  orangeSoft: '#FFE6D2',
  blue: '#6CB6FF',
  blueText: '#9CCEFF',
  line: 'rgba(255,255,255,0.08)',
  glass: 'rgba(255,255,255,0.05)',
  glassBorder: 'rgba(255,255,255,0.09)',
  field: 'rgba(0,0,0,0.3)',
};

export const F = {
  body: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semi: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  heavy: 'Geist_800ExtraBold',
  disp: 'BricolageGrotesque_700Bold',
  dispHeavy: 'BricolageGrotesque_800ExtraBold',
  serif: 'CormorantGaramond_700Bold',
};

export const CAT_COLORS: Record<string, string> = {
  'Food & Drink': '#A594FF',
  Shopping: '#F784C5',
  Bills: '#6CB6FF',
  Groceries: '#4FD1C5',
  Entertainment: '#F2C14E',
  Transport: '#FF9F5A',
  Health: '#B5E36C',
  Travel: '#8B93B0',
  Income: '#9CCEFF',
};

/** Frosted glass on web; a translucent panel on native. */
export const glassWeb: ViewStyle =
  Platform.OS === 'web'
    ? ({ backdropFilter: 'blur(24px) saturate(150%)', WebkitBackdropFilter: 'blur(24px) saturate(150%)' } as ViewStyle)
    : {};

export const shadow: ViewStyle = {
  boxShadow: '0px 18px 40px -18px rgba(0,0,0,0.7)',
} as ViewStyle;
