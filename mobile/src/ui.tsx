import { createContext, useContext, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { GlassSurface } from './glass';
import { AppIcon } from './symbol';
import { hapticSelection } from './haptics';
import { enterDown, enterReveal, FocusFade, layoutSpring, PressableScale } from './motion';
import { useKorak } from './state';
import { TAB_BAR_BODY, cardShadow, type as font, usePalette } from './theme';

export const ShowsTabBar = createContext(true);

export function useTabClearance() {
  const insets = useSafeAreaInsets();
  return TAB_BAR_BODY + insets.bottom;
}

export function BrandBar({ onHeight }: { onHeight?: (height: number) => void }) {
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { data, setPicking } = useKorak();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  function openAccount() {
    const names = [
      ...(navigation.getState()?.routeNames ?? []),
      ...(navigation.getParent()?.getState()?.routeNames ?? []),
    ];
    if (names.includes('Profil')) navigation.navigate('Profil');
    else setPicking(true);
  }
  return (
    <View
      onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}
      style={styles.brandWrap}
      pointerEvents="box-none"
    >
      <GlassSurface
        separator="bottom"
        style={[styles.brandBar, { paddingTop: insets.top + 8 }]}
      >
        <View style={styles.brandMark}>
          <View style={[styles.monogram, { borderColor: p.purple }]}>
            <Text style={[styles.monogramText, { color: p.purple }]}>M</Text>
          </View>
          <Text style={[styles.brand, { color: p.ink }]}>Mentro</Text>
        </View>
        {data ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Nalog, ${data.me.name}`}
            onPress={openAccount}
            style={styles.roleHit}
          >
            <GlassSurface effect="clear" style={styles.roleChip}>
              <View style={[styles.avatar, { backgroundColor: p.avatarBg }]}>
                <Text style={[styles.avatarText, { color: p.avatarInk }]}>{data.me.name[0]}</Text>
              </View>
              <Text style={[styles.roleName, { color: p.ink }]}>{data.me.name}</Text>
            </GlassSurface>
          </PressableScale>
        ) : null}
      </GlassSurface>
    </View>
  );
}

export function Frame({ children }: { children: ReactNode }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const showsTab = useContext(ShowsTabBar);
  const tabClearance = useTabClearance();
  const clearance = showsTab ? tabClearance : insets.bottom + 16;
  const [header, setHeader] = useState(insets.top + 62);
  return (
    <FocusFade>
      <View style={[styles.screen, { backgroundColor: p.paper }]}>
        <ScrollView
          contentContainerStyle={{
            paddingTop: header + 8,
            paddingBottom: clearance + 24,
            paddingHorizontal: 16,
          }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <Animated.View style={styles.stack} layout={layoutSpring}>
            {children}
          </Animated.View>
        </ScrollView>
        <BrandBar onHeight={setHeader} />
      </View>
    </FocusFade>
  );
}

export function Panel({
  children,
  index = 0,
  reveal = false,
}: {
  children: ReactNode;
  index?: number;
  reveal?: boolean;
}) {
  const p = usePalette();
  return (
    <Animated.View
      entering={reveal ? enterReveal() : enterDown(index)}
      layout={layoutSpring}
      style={[
        styles.panel,
        { backgroundColor: p.card, borderColor: p.line },
        cardShadow(p.dark),
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Title({ children }: { children: string }) {
  const p = usePalette();
  return (
    <Animated.Text accessibilityRole="header" entering={enterDown(0)} style={[styles.title, { color: p.ink }]}>
      {children}
    </Animated.Text>
  );
}

export function Eyebrow({ children }: { children: string }) {
  const p = usePalette();
  return <Text style={[styles.eyebrow, { color: p.eyebrow }]}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  const p = usePalette();
  return <Text style={[styles.muted, { color: p.soft }]}>{children}</Text>;
}

export function Tag({ label, tone = 'submitted' }: { label: string; tone?: string }) {
  const p = usePalette();
  const tones: Record<string, { bg: string; fg: string }> = {
    submitted: { bg: p.submittedBg, fg: p.submittedFg },
    accepted: { bg: p.greenBg, fg: p.greenInk },
    registered: { bg: p.greenBg, fg: p.greenInk },
    invited: { bg: p.invitedBg, fg: p.invitedFg },
    declined: { bg: p.wrongBg, fg: p.alert },
    withdrawn: { bg: p.withdrawnBg, fg: p.withdrawnFg },
    confirmed: { bg: p.greenBg, fg: p.greenInk },
    proposed: { bg: p.invitedBg, fg: p.invitedFg },
  };
  const palette = tones[tone] || tones.submitted;
  return (
    <View style={[styles.tag, { backgroundColor: palette.bg }]}>
      <Text style={[styles.tagText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        kind === 'primary' && { backgroundColor: p.purple },
        kind === 'secondary' && { backgroundColor: p.card, borderWidth: 1, borderColor: p.line },
        kind === 'danger' && { backgroundColor: p.danger },
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          kind === 'secondary' && { color: p.ink },
          kind === 'primary' && { color: p.onAccent },
          kind === 'danger' && { color: p.white },
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  multiline,
  maxLength = 1200,
  placeholder,
  compact,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  maxLength?: number;
  placeholder?: string;
  compact?: boolean;
}) {
  const p = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={p.softHex}
        accessibilityLabel={label}
        style={[
          styles.input,
          {
            backgroundColor: p.card,
            borderColor: p.input,
            color: p.ink,
          },
          multiline && styles.area,
          compact && styles.compact,
        ]}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
    </View>
  );
}

export function Choice({
  label,
  selected,
  onPress,
  disabled,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        void hapticSelection();
        onPress();
      }}
      style={[
        styles.choice,
        { borderColor: p.line, backgroundColor: p.card },
        selected && { borderColor: p.paleBorder, backgroundColor: p.pale },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.choiceText, { color: selected ? p.purpleText : p.ink }]}>{label}</Text>
    </PressableScale>
  );
}

export function BackLink({ label = 'Nazad', onPress }: { label?: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={styles.backHit}>
      <AppIcon ios="chevron.left" fallback="chevron-back" size={18} color={p.purple} />
      <Text style={[styles.back, { color: p.purpleText }]}>{label}</Text>
    </PressableScale>
  );
}

export function ErrorToast() {
  const { error, clearError, picking, loading } = useKorak();
  const insets = useSafeAreaInsets();
  const p = usePalette();
  if (!error || picking || loading) return null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Zatvori poruku"
        onPress={clearError}
        style={[styles.toast, { bottom: insets.bottom + TAB_BAR_BODY + 16, backgroundColor: p.alert }]}
      >
        <Text style={[styles.toastText, { color: p.white }]}>{error} ×</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stack: { gap: 14 },
  brandWrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 8 },
  brandBar: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandMark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monogram: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  monogramText: { fontSize: 14, fontWeight: '800' },
  brand: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  roleHit: { minHeight: 44, justifyContent: 'center' },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 22,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700', fontSize: 15 },
  roleName: { fontWeight: '700', fontSize: 15 },
  panel: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  title: font.largeTitle,
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  muted: font.body,
  tag: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start' },
  tagText: { fontWeight: '700', fontSize: 13, lineHeight: 18 },
  button: {
    minHeight: 50,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: { fontWeight: '600', fontSize: 17, lineHeight: 22 },
  disabled: { opacity: 0.55 },
  field: { gap: 6 },
  label: { fontWeight: '600', fontSize: 15, lineHeight: 20 },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 17,
    lineHeight: 22,
    minHeight: 44,
  },
  area: { minHeight: 110, paddingTop: 12 },
  compact: { minHeight: 72 },
  choice: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: { fontWeight: '600', fontSize: 16, lineHeight: 21 },
  backHit: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  back: { fontWeight: '600', fontSize: 17, lineHeight: 22 },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  toastText: { fontWeight: '600', textAlign: 'center', fontSize: 15, lineHeight: 20 },
});
