import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSurface } from '../glass';
import { AppIcon } from '../symbol';
import { hapticSuccess } from '../haptics';
import { roleLabels } from '../labels';
import { Enter, PressableScale } from '../motion';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId } from '../types';
import { Button } from '../ui';

export function RolePicker() {
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { data, loading, error, roleKey, baseUrl, switchRole, setBaseUrl, setPicking, reload, clearError } =
    useKorak();
  const [pending, setPending] = useState('');
  const [address, setAddress] = useState(baseUrl);
  const [savingAddress, setSavingAddress] = useState(false);
  const [header, setHeader] = useState(insets.top + 62);

  useEffect(() => {
    setAddress(baseUrl);
  }, [baseUrl]);

  async function choose(key: string) {
    if (pending) return;
    setPending(key);
    const ok = await switchRole(key);
    if (ok) void hapticSuccess();
    setPending('');
  }

  async function saveAddress() {
    setSavingAddress(true);
    const ok = await setBaseUrl(address);
    if (ok) void hapticSuccess();
    setSavingAddress(false);
  }

  return (
    <View style={[styles.screen, { backgroundColor: p.paper }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: header + 12, paddingBottom: insets.bottom + 28 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.kicker, { color: p.eyebrow }]}>Mentorstvo 2.0 · HZS 9</Text>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>
          Izaberi demo ulogu
        </Text>
        <Text style={[styles.lead, { color: p.soft }]}>
          Poveži mentore i učeničke timove. Mina, Vuk, Nordeus i ostali su izmišljeni nalozi iz
          iste probe. Una učenica i Una mentorka nisu ista osoba.
        </Text>
        {roleKey ? (
          <PressableScale accessibilityRole="button" onPress={() => setPicking(false)} style={styles.back}>
            <AppIcon ios="chevron.left" fallback="chevron-back" size={18} color={p.purple} />
            <Text style={[styles.backText, { color: p.purpleText }]}>Nazad</Text>
          </PressableScale>
        ) : null}
        {error ? (
          <PressableScale accessibilityRole="button" onPress={clearError} style={[styles.error, { backgroundColor: p.alert }]}>
            <Text style={[styles.errorText, { color: p.white }]}>{error} ×</Text>
          </PressableScale>
        ) : null}
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={p.purple} />
            <Text style={[styles.lead, { color: p.soft }]}>Učitavanje…</Text>
          </View>
        ) : null}
        {!loading && !data ? <Button label="Pokušaj ponovo" onPress={() => void reload()} /> : null}
        {data ? (
          <View style={styles.groups}>
            <Group title={roleLabels.students}>
              {data.students.map((person, index) => (
                <Enter key={`students-${person.id}`} index={index}>
                  <PersonCard
                    name={person.name}
                    detail="Učenik · prijave, termin i portfolio"
                    active={roleKey === `students-${person.id}`}
                    busy={pending === `students-${person.id}`}
                    disabled={!!pending}
                    onPress={() => void choose(`students-${person.id}`)}
                  />
                </Enter>
              ))}
            </Group>
            <Group title={roleLabels.companies}>
              {data.companies.filter((person) => !person.demo).map((person, index) => (
                <Enter key={`companies-${person.id}`} index={index}>
                  <PersonCard
                    name={person.name}
                    detail="Kompanija · bira ko dobija mentora"
                    active={roleKey === `companies-${person.id}`}
                    busy={pending === `companies-${person.id}`}
                    disabled={!!pending}
                    onPress={() => void choose(`companies-${person.id}`)}
                  />
                </Enter>
              ))}
            </Group>
            <Group title={roleLabels.mentors}>
              {data.mentors.map((person, index) => (
                <Enter key={`mentors-${person.id}`} index={index}>
                  <PersonCard
                    name={person.name}
                    detail={`${person.specialty} · ${byId(data.companies, person.companyId)?.name || 'Kompanija'}`}
                    active={roleKey === `mentors-${person.id}`}
                    busy={pending === `mentors-${person.id}`}
                    disabled={!!pending}
                    onPress={() => void choose(`mentors-${person.id}`)}
                  />
                </Enter>
              ))}
            </Group>
          </View>
        ) : null}
        <View style={[styles.server, { backgroundColor: p.card, borderColor: p.line }]}>
          <Text style={[styles.serverTitle, { color: p.ink }]}>Adresa servera</Text>
          <Text style={[styles.serverHelp, { color: p.soft }]}>
            Simulator: http://localhost:8011. Telefon u istoj mreži: http://LAN-IP:8011
          </Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="http://localhost:8011"
            placeholderTextColor={p.softHex}
            style={[styles.input, { borderColor: p.input, color: p.ink, backgroundColor: p.paper }]}
          />
          <Button
            label={savingAddress ? 'Proveravam…' : 'Sačuvaj adresu'}
            kind="secondary"
            disabled={savingAddress || address.trim().replace(/\/$/, '') === baseUrl}
            onPress={() => void saveAddress()}
          />
        </View>
        <Text style={[styles.footer, { color: p.footer }]}>Lokalna proba sa izmišljenim timovima.</Text>
      </ScrollView>
      <View onLayout={(event) => setHeader(event.nativeEvent.layout.height)} style={styles.header} pointerEvents="box-none">
        <GlassSurface separator="bottom" style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
          <View style={styles.brandMark}>
            <AppIcon ios="chevron.right" fallback="chevron-forward" size={14} color={p.inkHex} />
            <AppIcon ios="chevron.right" fallback="chevron-forward" size={14} color={p.inkHex} />
            <Text style={[styles.brand, { color: p.ink }]}>Korak</Text>
          </View>
        </GlassSurface>
      </View>
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: p.eyebrow }]}>{title}</Text>
      {children}
    </View>
  );
}

function PersonCard({
  name,
  detail,
  active,
  busy,
  disabled,
  onPress,
}: {
  name: string;
  detail: string;
  active: boolean;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: disabled && !busy }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.person,
        { backgroundColor: p.card, borderColor: p.line },
        active && { borderColor: p.paleBorder, backgroundColor: p.pale },
        disabled && !busy && styles.dimmed,
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: p.avatarBg }]}>
        <Text style={[styles.avatarText, { color: p.avatarInk }]}>{name[0]}</Text>
      </View>
      <View style={styles.personText}>
        <Text style={[styles.personName, { color: p.ink }]}>{name}</Text>
        <Text style={[styles.personDetail, { color: p.soft }]}>{detail}</Text>
      </View>
      {busy ? <ActivityIndicator color={p.purple} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 8 },
  headerBar: { paddingHorizontal: 20, paddingBottom: 10 },
  brand: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  content: { paddingHorizontal: 20, gap: 14 },
  kicker: { fontWeight: '700', letterSpacing: 0.4, fontSize: 13, lineHeight: 18 },
  title: { ...font.largeTitle, marginTop: 8 },
  lead: font.body,
  brandMark: { flexDirection: 'row', alignItems: 'center' },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontWeight: '600', fontSize: 17, lineHeight: 22 },
  error: { borderRadius: 14, padding: 12, minHeight: 44, justifyContent: 'center' },
  errorText: { fontWeight: '600', textAlign: 'center' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  groups: { gap: 18, marginTop: 6 },
  group: { gap: 8 },
  groupTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    minHeight: 72,
  },
  dimmed: { opacity: 0.55 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '800', fontSize: 18 },
  personText: { flex: 1, gap: 2 },
  personName: { fontSize: 18, lineHeight: 23, fontWeight: '700' },
  personDetail: { fontSize: 13, lineHeight: 18 },
  server: {
    marginTop: 8,
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  serverTitle: { fontWeight: '700', fontSize: 17, lineHeight: 22 },
  serverHelp: { fontSize: 13, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 17,
  },
  footer: { textAlign: 'center', fontSize: 12, lineHeight: 16, marginTop: 4 },
});
