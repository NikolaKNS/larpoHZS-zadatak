import { useState, type ReactNode } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pickProfilePhoto } from './photo';
import { useKorak } from './state';
import type { Person, PortfolioSnapshot } from './types';
import { cardShadow, colors } from './theme';

export function monogram(name: string) {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('sr-Latn');
}

export function Monogram({ name }: { name: string }) {
  return (
    <View style={styles.monogram}>
      <Text style={styles.monogramText}>{monogram(name)}</Text>
    </View>
  );
}

function svgMarkup(photo: string) {
  const payload = photo.slice(photo.indexOf(',') + 1);
  try {
    return decodeURIComponent(payload);
  } catch {
    return payload;
  }
}

export function Avatar({ name, photo, size = 36 }: { name: string; photo?: string; size?: number }) {
  const radius = size / 2;
  return (
    <View style={[styles.face, { width: size, height: size, borderRadius: radius }]}>
      {photo?.startsWith('data:image/svg') ? (
        <SvgXml xml={svgMarkup(photo)} width={size} height={size} />
      ) : photo ? (
        <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: radius }} />
      ) : (
        <Text style={[styles.avatarText, { fontSize: Math.round(size * 0.42) }]}>{name?.[0] || ''}</Text>
      )}
    </View>
  );
}

export function Faces({ people }: { people: { id: number; name: string; photo?: string }[] }) {
  const list = people.filter((person) => person?.name);
  return (
    <View style={styles.faces}>
      {list.map((person, index) => (
        <View key={person.id} style={styles.faceRow}>
          {index > 0 ? <Text style={styles.faceJoin}>i</Text> : null}
          <Avatar name={person.name} photo={person.photo} size={28} />
          <Text style={styles.faceName}>{person.name}</Text>
        </View>
      ))}
    </View>
  );
}

export function PhotoControls({ photo }: { photo?: string }) {
  const { run } = useKorak();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function choose() {
    setPending(true);
    setError('');
    try {
      const next = await pickProfilePhoto();
      if (next) await run({ action: 'profilePhoto', photo: next });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Slika nije sačuvana.');
    }
    setPending(false);
  }
  return (
    <View style={styles.photoBlock}>
      <Button
        kind="secondary"
        label={pending ? 'Čuvam…' : photo ? 'Promeni sliku' : 'Dodaj sliku'}
        disabled={pending}
        onPress={() => void choose()}
        icon={<Ionicons name="camera-outline" size={18} color={colors.ink} />}
      />
      {photo ? (
        <Button
          kind="secondary"
          label="Ukloni sliku"
          disabled={pending}
          onPress={() => void run({ action: 'profilePhoto', photo: '' })}
        />
      ) : null}
      <Text style={styles.muted}>Slika nije obavezna.</Text>
      {error ? <Text style={styles.photoError}>{error}</Text> : null}
    </View>
  );
}

export function PortfolioList({
  portfolios,
  students,
}: {
  portfolios?: PortfolioSnapshot[];
  students: Person[];
}) {
  if (!portfolios?.length) return null;
  return (
    <View style={styles.portfolioList}>
      {portfolios.map((item) => {
        const name = students.find((person) => person.id === item.studentId)?.name;
        const empty =
          !item.school &&
          !item.bio &&
          !item.tags?.length &&
          !item.interests?.length &&
          !item.projects?.length;
        return (
          <View key={item.studentId} style={styles.portfolio}>
            <Text style={styles.portfolioTitle}>Portfolio{name ? ' · ' + name : ''}</Text>
            {empty ? (
              <Text style={styles.portfolioBody}>Škola, interesovanja i projekti nisu uneti.</Text>
            ) : (
              <>
                {item.school ? <Text style={styles.portfolioBody}>{item.school}</Text> : null}
                {item.bio ? <Text style={styles.portfolioBody}>{item.bio}</Text> : null}
                {item.tags?.length ? (
                  <Text style={styles.portfolioBody}>Veštine · {item.tags.join(', ')}</Text>
                ) : null}
                {item.interests?.length ? (
                  <Text style={styles.portfolioBody}>Interesovanja · {item.interests.join(', ')}</Text>
                ) : null}
                {item.projects?.map((project) => (
                  <Text key={project.id} style={styles.portfolioBody}>
                    {project.title}
                    {project.body ? ' · ' + project.body : ''}
                    {project.url ? (
                      <Text style={styles.portfolioLink} onPress={() => Linking.openURL(project.url).catch(() => {})}>
                        {' '}
                        Otvori projekat
                      </Text>
                    ) : null}
                  </Text>
                ))}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

export function MentroMark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityElementsHidden>
      <Circle cx={16} cy={16} r={13.2} stroke={colors.ink} strokeWidth={1.65} fill="none" />
      <Path
        d="M9.1 22.2V10.1L16 16.15 22.9 10.1v12.1"
        stroke={colors.ink}
        strokeWidth={1.65}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MentroWordmark({ size = 22 }: { size?: number }) {
  return (
    <View style={styles.wordmark} accessibilityRole="header" accessibilityLabel="Mentro">
      <MentroMark size={size + 8} />
      <Text style={[styles.brand, { fontSize: size, letterSpacing: -0.8 }]}>Mentro</Text>
    </View>
  );
}

export function BrandBar() {
  const insets = useSafeAreaInsets();
  const { data, setPicking } = useKorak();
  return (
    <View style={[styles.brandBar, { paddingTop: insets.top + 8 }]}>
      <MentroWordmark size={22} />
      {data ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Promeni demo ulogu, sada ${data.me.name}`}
          onPress={() => setPicking(true)}
          style={({ pressed }) => [styles.roleChip, pressed && styles.pressed]}
        >
          <Avatar name={data.me.name} photo={data.me.photo} size={32} />
          <Text style={styles.roleName}>{data.me.name}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Frame({ children }: { children: ReactNode }) {
  return (
    <View style={styles.screen}>
      <BrandBar />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Eyebrow({ children }: { children: string }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function Tag({ label, tone = 'submitted' }: { label: string; tone?: string }) {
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
  icon,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.primary,
        kind === 'secondary' && styles.secondary,
        kind === 'danger' && styles.danger,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View style={styles.buttonRow}>
        {icon}
        <Text
          style={[
            styles.buttonText,
            kind === 'secondary' && styles.secondaryText,
            kind === 'danger' && styles.dangerText,
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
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
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.soft}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.area, compact && styles.compact]}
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceOn,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function BackLink({ label = 'Nazad', onPress }: { label?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.backHit}>
      <Text style={styles.back}>← {label}</Text>
    </Pressable>
  );
}

export function ErrorToast() {
  const { error, clearError, picking, loading } = useKorak();
  const insets = useSafeAreaInsets();
  if (!error || picking || loading) return null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Zatvori poruku"
        onPress={clearError}
        style={[styles.toast, { bottom: insets.bottom + 74 }]}
      >
        <Text style={styles.toastText}>
          {error} ×
        </Text>
      </Pressable>
    </View>
  );
}

const tones: Record<string, { bg: string; fg: string }> = {
  submitted: { bg: colors.pale, fg: '#4c29b8' },
  accepted: { bg: colors.greenBg, fg: colors.greenInk },
  registered: { bg: colors.greenBg, fg: colors.greenInk },
  invited: { bg: '#fff3d6', fg: '#8a5a00' },
  declined: { bg: '#fde8ee', fg: colors.alert },
  withdrawn: { bg: '#eeeef2', fg: colors.soft },
  confirmed: { bg: colors.greenBg, fg: colors.greenInk },
  proposed: { bg: '#fff3d6', fg: '#8a5a00' },
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  brandBar: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { fontWeight: '800', color: colors.ink },
  roleChip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.avatarInk, fontWeight: '700', fontSize: 15 },
  face: {
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  faces: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  faceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faceJoin: { color: colors.soft, fontWeight: '600' },
  faceName: { color: colors.ink, fontWeight: '700' },
  photoBlock: { gap: 8, alignItems: 'flex-start' },
  photoError: { color: colors.alert, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monogram: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: { color: '#ffdb59', fontWeight: '800', fontSize: 11, letterSpacing: -0.4 },
  portfolioList: { gap: 8 },
  portfolio: {
    gap: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.paper,
  },
  portfolioTitle: { fontWeight: '800', color: colors.ink },
  portfolioBody: { color: colors.ink, lineHeight: 20 },
  portfolioLink: { color: colors.purple, fontWeight: '700' },
  roleName: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  scroll: { padding: 16, paddingBottom: 36, gap: 14 },
  panel: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
    ...cardShadow,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  eyebrow: {
    color: '#6043c6',
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  muted: { color: colors.soft, fontSize: 15, lineHeight: 21 },
  tag: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start' },
  tagText: { fontWeight: '700', fontSize: 13 },
  button: {
    minHeight: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primary: { backgroundColor: colors.purple },
  secondary: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  danger: { backgroundColor: colors.danger },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  secondaryText: { color: colors.ink },
  dangerText: { color: colors.white },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.82 },
  field: { gap: 6 },
  label: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    minHeight: 48,
  },
  area: { minHeight: 110, paddingTop: 12 },
  compact: { minHeight: 72 },
  choice: {
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceOn: { borderColor: '#c5b9ff', backgroundColor: colors.pale },
  choiceText: { color: colors.ink, fontWeight: '600' },
  choiceTextOn: { color: colors.purple },
  backHit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  back: { color: colors.purple, fontWeight: '700', fontSize: 16 },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: colors.alert,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  toastText: { color: colors.white, fontWeight: '600', textAlign: 'center' },
});
