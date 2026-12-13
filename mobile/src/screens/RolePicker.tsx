import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roleLabels } from '../labels';
import { useKorak } from '../state';
import { Avatar, Button } from '../ui';
import { colors } from '../theme';

export function RolePicker() {
  const insets = useSafeAreaInsets();
  const { data, demoAccounts, loading, error, baseUrl, switchRole, setBaseUrl, setPicking, reload, clearError } =
    useKorak();
  const roleKey = data?.me.key;
  const [pending, setPending] = useState('');
  const [draft, setAddress] = useState<string | null>(null);
  const address = draft ?? baseUrl;
  const [savingAddress, setSavingAddress] = useState(false);

  async function choose(key: string) {
    if (pending) return;
    setPending(key);
    await switchRole(key);
    setPending('');
  }

  async function saveAddress() {
    setSavingAddress(true);
    await setBaseUrl(address);
    setSavingAddress(false);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>❯❯ Korak</Text>
        <Text style={styles.kicker}>Mentorstvo 2.0 · HZS 9</Text>
        <Text style={styles.title}>Izaberi demo ulogu</Text>
        <Text style={styles.lead}>
          Poveži mentore i učeničke timove. Demo nalozi su lokalna proba: imena kompanija su
          stvarna, a timovi i prijave nisu. Una učenica i Una mentorka nisu ista osoba.
        </Text>
        {roleKey ? (
          <Pressable accessibilityRole="button" onPress={() => setPicking(false)} style={styles.back}>
            <Text style={styles.backText}>← Nazad</Text>
          </Pressable>
        ) : null}
        {error ? (
          <Pressable accessibilityRole="button" onPress={clearError} style={styles.error}>
            <Text style={styles.errorText}>{error} ×</Text>
          </Pressable>
        ) : null}
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.purple} />
            <Text style={styles.lead}>Učitavanje…</Text>
          </View>
        ) : null}
        {!loading && !demoAccounts.length ? (
          <Button label="Pokušaj ponovo" onPress={() => void reload()} />
        ) : null}
        {demoAccounts.length ? (
          <View style={styles.groups}>
            <Group title={roleLabels.students}>
              {demoAccounts.filter((a) => a.role === 'students').map((person) => (
                <PersonCard
                  key={person.key}
                  name={person.name}
                  photo={person.photo}
                  detail="Učenik · prijave, termin i portfolio"
                  active={roleKey === person.key}
                  busy={pending === person.key}
                  disabled={!!pending || savingAddress}
                  onPress={() => void choose(person.key)}
                />
              ))}
            </Group>
            <Group title={roleLabels.companies}>
              {demoAccounts.filter((a) => a.role === 'companies').map((person) => (
                <PersonCard
                  key={person.key}
                  name={person.name}
                  detail="Kompanija · bira ko dobija mentora"
                  active={roleKey === person.key}
                  busy={pending === person.key}
                  disabled={!!pending || savingAddress}
                  onPress={() => void choose(person.key)}
                />
              ))}
            </Group>
            <Group title={roleLabels.mentors}>
              {demoAccounts.filter((a) => a.role === 'mentors').map((person) => (
                <PersonCard
                  key={person.key}
                  name={person.name}
                  photo={person.photo}
                  detail={`${person.specialty} · ${person.companyName || 'Kompanija'}`}
                  active={roleKey === person.key}
                  busy={pending === person.key}
                  disabled={!!pending || savingAddress}
                  onPress={() => void choose(person.key)}
                />
              ))}
            </Group>
          </View>
        ) : null}
        <View style={styles.server}>
          <Text style={styles.serverTitle}>Adresa servera</Text>
          <Text style={styles.serverHelp}>
            Simulator: http://localhost:8011. Telefon u istoj mreži: http://LAN-IP:8011
          </Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="http://localhost:8011"
            placeholderTextColor={colors.soft}
            style={styles.input}
          />
          <Button
            label={savingAddress ? 'Proveravam…' : 'Sačuvaj adresu'}
            kind="secondary"
            disabled={loading || !!pending || savingAddress || address.trim().replace(/\/$/, '') === baseUrl}
            onPress={() => void saveAddress()}
          />
        </View>
        <Text style={styles.footer}>Lokalna proba sa izmišljenim timovima.</Text>
      </ScrollView>
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      {children}
    </View>
  );
}

function PersonCard({
  name,
  photo,
  detail,
  active,
  busy,
  disabled,
  onPress,
}: {
  name: string;
  photo?: string;
  detail: string;
  active: boolean;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: disabled && !busy }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.person,
        active && styles.personOn,
        pressed && !disabled && styles.pressed,
        disabled && !busy && styles.dimmed,
      ]}
    >
      <Avatar name={name} photo={photo} size={44} />
      <View style={styles.personText}>
        <Text style={styles.personName}>{name}</Text>
        <Text style={styles.personDetail}>{detail}</Text>
      </View>
      {busy ? <ActivityIndicator color={colors.purple} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  brand: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  kicker: { color: '#6043c6', fontWeight: '700', letterSpacing: 0.4, marginTop: -6 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: colors.ink, marginTop: 8 },
  lead: { color: colors.soft, fontSize: 16, lineHeight: 23 },
  back: { minHeight: 44, justifyContent: 'center' },
  backText: { color: colors.purple, fontWeight: '700', fontSize: 16 },
  error: { backgroundColor: colors.alert, borderRadius: 14, padding: 12 },
  errorText: { color: colors.white, fontWeight: '600', textAlign: 'center' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  groups: { gap: 18, marginTop: 6 },
  group: { gap: 8 },
  groupTitle: {
    color: '#6043c6',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    minHeight: 72,
  },
  personOn: { borderColor: '#c5b9ff', backgroundColor: colors.pale },
  pressed: { opacity: 0.86 },
  dimmed: { opacity: 0.55 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.avatarInk, fontWeight: '800', fontSize: 18 },
  personText: { flex: 1, gap: 2 },
  personName: { fontSize: 18, fontWeight: '800', color: colors.ink },
  personDetail: { color: colors.soft, fontSize: 13 },
  server: {
    marginTop: 8,
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  serverTitle: { fontWeight: '800', fontSize: 16, color: colors.ink },
  serverHelp: { color: colors.soft, fontSize: 13, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: 11,
    paddingHorizontal: 12,
    minHeight: 48,
    fontSize: 16,
    color: colors.ink,
  },
  footer: { textAlign: 'center', color: '#737184', fontSize: 12, marginTop: 4 },
});
