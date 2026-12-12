import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roleLabels } from '../labels';
import { useKorak } from '../state';
import type { Role } from '../types';
import { Button, Choice, Field, Muted, Panel, Title } from '../ui';
import { colors } from '../theme';

const roles: Role[] = ['students', 'companies', 'mentors'];
const names = { students: 'Učenik', companies: 'Kompanija', mentors: 'Mentor' };

export function RolePicker() {
  const insets = useSafeAreaInsets();
  const { data, loading, error, baseUrl, setBaseUrl, setPicking, clearError, logout } = useKorak();
  const [address, setAddress] = useState(baseUrl);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAddress(baseUrl);
  }, [baseUrl]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <Text style={styles.brand}>❯❯ Korak</Text>
        <Text style={styles.kicker}>Mentorstvo 2.0 · HZS 9</Text>
        {error ? (
          <Pressable accessibilityRole="button" onPress={clearError} style={styles.error}>
            <Text style={styles.errorText}>{error} ×</Text>
          </Pressable>
        ) : null}
        {loading ? (
          <ActivityIndicator color={colors.purple} />
        ) : data ? (
          <Panel>
            <Title>{data.me.name}</Title>
            <Muted>{names[data.me.role]}</Muted>
            {data.inviteCode ? (
              <>
                <Muted>Pozivni kod za registraciju mentora tvoje kompanije</Muted>
                <Text selectable style={styles.label}>{data.inviteCode}</Text>
              </>
            ) : null}
            <Button label="Nazad" onPress={() => setPicking(false)} />
            <Button kind="secondary" label="Odjavi se" onPress={logout} />
          </Panel>
        ) : (
          <>
            <AuthForm key={baseUrl} busy={busy} setBusy={setBusy} />
            <Panel>
              <Text style={styles.label}>Adresa servera</Text>
              <Muted>Za telefon unesi adresu računara u istoj mreži.</Muted>
              <TextInput
                accessibilityLabel="Adresa servera"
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
                label={address.trim().replace(/\/$/, '') === baseUrl ? 'Proveri vezu' : 'Sačuvaj adresu'}
                kind="secondary"
                disabled={busy}
                onPress={async () => {
                  setBusy(true);
                  await setBaseUrl(address);
                  setBusy(false);
                }}
              />
            </Panel>
          </>
        )}
        <Text style={styles.footer}>Lokalna proba sa izmišljenim timovima.</Text>
      </ScrollView>
    </View>
  );
}

function AuthForm({ busy, setBusy }: { busy: boolean; setBusy: (busy: boolean) => void }) {
  const { authenticate, demoAccounts, clearError } = useKorak();
  const [register, setRegister] = useState(false);
  const [role, setRole] = useState<Role>('students');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const mentor = role === 'mentors';

  async function submit(key?: string) {
    if (busy) return;
    setBusy(true);
    if (key) await authenticate({ action: 'demo', key });
    else if (register) {
      await authenticate({ action: 'register', name, role, email, password,
        inviteCode: mentor ? inviteCode : undefined });
    } else await authenticate({ action: 'login', email, password });
    setBusy(false);
  }

  return (
    <>
      <Panel>
        <Title>{register ? 'Registracija' : 'Prijava'}</Title>
        {register ? (
          <>
            <View style={styles.row}>
              {roles.map((item) => (
                <Choice key={item} label={names[item]} selected={item === role}
                  onPress={() => setRole(item)} disabled={busy} />
              ))}
            </View>
            <Field label={role === 'companies' ? 'Naziv kompanije' : 'Ime'}
              value={name} onChangeText={setName} maxLength={60} />
            {mentor ? (
              <Field label="Pozivni kod kompanije" value={inviteCode}
                onChangeText={setInviteCode} maxLength={64} />
            ) : null}
          </>
        ) : null}
        <Text style={styles.label}>Imejl adresa</Text>
        <TextInput accessibilityLabel="Imejl adresa" value={email} onChangeText={setEmail}
          autoCapitalize="none" autoCorrect={false} autoComplete="email"
          maxLength={254} keyboardType="email-address" style={styles.input} />
        <Text style={styles.label}>Lozinka</Text>
        <TextInput accessibilityLabel="Lozinka" value={password} onChangeText={setPassword}
          autoCapitalize="none" autoCorrect={false} secureTextEntry maxLength={128}
          autoComplete={register ? 'new-password' : 'current-password'} style={styles.input} />
        {register ? <Muted>Lozinka treba da ima od 8 do 128 znakova.</Muted> : null}
        <Button
          label={busy ? 'Sačekaj…' : register ? 'Napravi nalog' : 'Prijavi se'}
          disabled={busy || !email.trim() || !password || (register && (!name.trim() || (mentor && !inviteCode.trim())))}
          onPress={() => void submit()}
        />
        <Button
          label={register ? 'Nazad na prijavu' : 'Registruj se'}
          kind="secondary"
          disabled={busy}
          onPress={() => {
            clearError();
            setPassword('');
            setRegister(!register);
          }}
        />
      </Panel>
      {!register && demoAccounts.length ? (
        <Panel>
          <Text style={styles.label}>Demo nalozi</Text>
          {roles.map((item) => (
            <View key={item} style={styles.group}>
              <Muted>{roleLabels[item]}</Muted>
              <View style={styles.row}>
                {demoAccounts.filter((person) => person.role === item).map((person) => (
                  <Choice key={person.key} label={person.name} disabled={busy}
                    onPress={() => void submit(person.key)} />
                ))}
              </View>
            </View>
          ))}
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingBottom: 28, gap: 14, width: '100%', maxWidth: 540, alignSelf: 'center' },
  brand: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  kicker: { color: '#6043c6', fontWeight: '700', letterSpacing: 0.4, marginTop: -6 },
  error: { backgroundColor: colors.alert, borderRadius: 14, padding: 12 },
  errorText: { color: colors.white, fontWeight: '600', textAlign: 'center' },
  group: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontWeight: '700', fontSize: 16, color: colors.ink },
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
