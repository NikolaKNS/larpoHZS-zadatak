import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

/**
 * Black-first Korak palette.
 * Pure black is the app background. Ink Black is cards and surfaces.
 * Deep Space Blue is only for elevated pieces and the menu bar tint.
 */
export const tokens = {
  black: '#000000',
  nearBlack: '#0A0F14',
  ink: '#051923',
  deep: '#003554',
  baltic: '#006494',
  sky: '#00A6FB',
  steel: '#0582CA',
  text: '#FFFFFF',
  soft: '#C5D7E2',
  skip: '#FF6B7A',
  danger: '#C42348',
  ok: '#3DDC97',
  okBg: '#0E3B2E',
  onSky: '#000000',
} as const;

/** Aliases kept so existing screens read one palette object. */
export const colors = {
  purple: tokens.sky,
  purpleDeep: tokens.steel,
  white: tokens.text,
  danger: tokens.danger,
  event: tokens.sky,
  internship: tokens.steel,
  shadow: tokens.black,
} as const;

export type Palette = {
  dark: boolean;
  ink: string;
  soft: string;
  line: string;
  paper: string;
  card: string;
  elevated: string;
  inkHex: string;
  softHex: string;
  lineHex: string;
  paperHex: string;
  cardHex: string;
  purple: string;
  purpleText: string;
  pale: string;
  paleBorder: string;
  white: string;
  onAccent: string;
  danger: string;
  alert: string;
  greenInk: string;
  greenBg: string;
  avatarBg: string;
  avatarInk: string;
  event: string;
  internship: string;
  input: string;
  shadow: string;
  eyebrow: string;
  footer: string;
  track: string;
  codeBg: string;
  codeFg: string;
  mine: string;
  theirs: string;
  submittedBg: string;
  submittedFg: string;
  invitedBg: string;
  invitedFg: string;
  withdrawnBg: string;
  withdrawnFg: string;
  wrongBg: string;
  wrongBorder: string;
  wrongFg: string;
  rightBg: string;
  rightBorder: string;
  rightFg: string;
  frost: string;
  skip: string;
};

export function createPalette(): Palette {
  return {
    dark: false,
    ink: '#171928',
    soft: '#585f73',
    line: '#e4e3ec',
    paper: '#f7f8fc',
    card: '#ffffff',
    elevated: '#eee9ff',
    inkHex: '#171928',
    softHex: '#585f73',
    lineHex: '#e4e3ec',
    paperHex: '#f7f8fc',
    cardHex: '#ffffff',
    purple: '#5b3de4',
    purpleText: '#5b3de4',
    pale: '#eee9ff',
    paleBorder: '#d9d0ff',
    white: '#ffffff',
    onAccent: '#ffffff',
    danger: tokens.danger,
    alert: tokens.skip,
    greenInk: '#0E6B45',
    greenBg: '#E5F8EF',
    avatarBg: '#eee9ff',
    avatarInk: '#5b3de4',
    event: '#5b3de4',
    internship: '#3d2a9e',
    input: '#ffffff',
    shadow: '#171928',
    eyebrow: '#5b3de4',
    footer: '#585f73',
    track: '#f3f1f8',
    codeBg: '#171928',
    codeFg: '#f7f8fc',
    mine: '#eee9ff',
    theirs: '#ffffff',
    submittedBg: '#eee9ff',
    submittedFg: '#5b3de4',
    invitedBg: '#FFF4DE',
    invitedFg: '#8A5A00',
    withdrawnBg: '#f3f1f8',
    withdrawnFg: '#585f73',
    wrongBg: '#FDE8EC',
    wrongBorder: tokens.danger,
    wrongFg: '#9E1230',
    rightBg: '#E5F8EF',
    rightBorder: '#1F6B52',
    rightFg: '#0E6B45',
    frost: 'rgba(255, 255, 255, 0.88)',
    skip: tokens.skip,
  };
}

export function usePalette() {
  useColorScheme();
  return useMemo(() => createPalette(), []);
}

export function cardShadow(_dark?: boolean) {
  return {
    shadowColor: tokens.black,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  } as const;
}

export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' as const, letterSpacing: 0.37 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: 0.35 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.41 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' as const, letterSpacing: -0.41 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const, letterSpacing: -0.24 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const, letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const, letterSpacing: 0 },
};

export const TAB_BAR_BODY = 49;

export const tracks = [
  'Data Science',
  'Mašinsko učenje',
  'AI inženjering',
  'Softverski inženjering',
  'Sajber bezbednost',
  'Infrastruktura',
] as const;
