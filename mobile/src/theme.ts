import { useMemo } from 'react';
import { Platform, PlatformColor, useColorScheme, type ColorValue } from 'react-native';

/** Brand accent. Stays the same in light and dark. */
export const colors = {
  purple: '#6238ea',
  purpleDeep: '#5124da',
  white: '#ffffff',
  danger: '#ad2646',
  event: '#ff7429',
  internship: '#1f8cff',
  shadow: '#26203e',
} as const;

export type Palette = {
  dark: boolean;
  ink: ColorValue;
  soft: ColorValue;
  line: ColorValue;
  paper: ColorValue;
  card: ColorValue;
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
};

function system(name: string, fallback: string): ColorValue {
  return Platform.OS === 'ios' ? PlatformColor(name) : fallback;
}

export function createPalette(dark: boolean): Palette {
  const inkHex = dark ? '#f4f2fa' : '#1b1929';
  const softHex = dark ? '#b0adc0' : '#605f70';
  const lineHex = dark ? '#3a3750' : '#e4e3ec';
  const paperHex = dark ? '#0c0b12' : '#f8f8fc';
  const cardHex = dark ? '#1c1b26' : '#ffffff';
  return {
    dark,
    ink: system('label', inkHex),
    soft: system('secondaryLabel', softHex),
    line: system('separator', lineHex),
    paper: system('systemGroupedBackground', paperHex),
    card: system('secondarySystemGroupedBackground', cardHex),
    inkHex,
    softHex,
    lineHex,
    paperHex,
    cardHex,
    purple: colors.purple,
    purpleText: dark ? '#c4b6ff' : colors.purple,
    pale: dark ? '#2a2348' : '#eee9ff',
    paleBorder: dark ? '#5c4db5' : '#c5b9ff',
    white: colors.white,
    danger: colors.danger,
    alert: dark ? '#e35d7a' : '#92213d',
    greenInk: dark ? '#8ee0c4' : '#12644d',
    greenBg: dark ? '#12382c' : '#e2f7ef',
    avatarBg: dark ? '#4a3512' : '#ffe19a',
    avatarInk: dark ? '#ffe19a' : '#643c0b',
    event: colors.event,
    internship: colors.internship,
    input: dark ? '#4a4760' : '#d7d5e0',
    shadow: colors.shadow,
    eyebrow: dark ? '#c4b6ff' : '#6043c6',
    footer: dark ? '#8e8a9e' : '#737184',
    track: dark ? '#2a2348' : '#eee9ff',
    codeBg: dark ? '#12111a' : '#171928',
    codeFg: '#f4f1ff',
    mine: dark ? '#2a2348' : '#eee9ff',
    theirs: dark ? '#16151f' : '#f8f8fc',
    submittedBg: dark ? '#2a2348' : '#eee9ff',
    submittedFg: dark ? '#c4b6ff' : '#4c29b8',
    invitedBg: dark ? '#3a2c12' : '#fff3d6',
    invitedFg: dark ? '#ffd27a' : '#8a5a00',
    withdrawnBg: dark ? '#2a2a32' : '#eeeef2',
    withdrawnFg: softHex,
    wrongBg: dark ? '#3a1824' : '#fde8ee',
    wrongBorder: dark ? '#7a3048' : '#f3b3c2',
    wrongFg: dark ? '#ffb3c4' : '#8d2040',
    rightBg: dark ? '#12382c' : '#e2f7ef',
    rightBorder: dark ? '#1f6b52' : '#9ad7c0',
    rightFg: dark ? '#8ee0c4' : '#12644d',
    frost: dark ? 'rgba(32, 30, 42, 0.82)' : 'rgba(255, 255, 255, 0.78)',
  };
}

export function usePalette() {
  const dark = useColorScheme() === 'dark';
  return useMemo(() => createPalette(dark), [dark]);
}

export function cardShadow(dark: boolean) {
  return {
    shadowColor: colors.shadow,
    shadowOpacity: dark ? 0.35 : 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  } as const;
}

/** iOS large title, title 2, body, subheadline, footnote, caption. */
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
