import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticSuccess } from '../haptics';
import { PressableScale } from '../motion';
import { useKorak } from '../state';
import { usePalette } from '../theme';

const LOGIN_KEY = 'korak.login';

const demoAccounts = [
  { email: 'mina@korak.dev', name: 'Mina', key: 'students-1' },
  { email: 'vuk@korak.dev', name: 'Vuk', key: 'students-2' },
  { email: 'una@korak.dev', name: 'Una', key: 'students-3' },
  { email: 'nordeus@korak.dev', name: 'Nordeus', key: 'companies-1' },
  { email: 'most@korak.dev', name: 'Most Softver', key: 'companies-2' },
  { email: 'una.mentor@korak.dev', name: 'Una', key: 'mentors-1' },
  { email: 'luka@korak.dev', name: 'Luka', key: 'mentors-2' },
];

type Account = { email: string; name: string; key: string };

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { data, loading, error, baseUrl, switchRole, setBaseUrl, reload, clearError } = useKorak();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [address, setAddress] = useState(baseUrl);

  useEffect(() => {
    setAddress(baseUrl);
  }, [baseUrl]);

  useEffect(() => {
    AsyncStorage.getItem(LOGIN_KEY).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as { accounts?: Account[] };
        if (Array.isArray(parsed.accounts)) setAccounts(parsed.accounts.filter((item) => item.email && item.key));
      } catch {
        setAccounts([]);
      }
    });
  }, []);

  async function remember(account: Account) {
    const next = [account, ...accounts.filter((item) => item.email !== account.email)];
    setAccounts(next);
    await AsyncStorage.setItem(LOGIN_KEY, JSON.stringify({ accounts: next }));
    await AsyncStorage.setItem('korak.role', account.key);
  }

  async function enter(account: Account) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const ok = await switchRole(account.key);
    if (ok) {
      await remember(account);
      void hapticSuccess();
    } else setMessage('Prijava nije uspela.');
    setBusy(false);
  }

  function submit() {
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setMessage('Unesi ispravnu imejl adresu.');
      return;
    }
    const known = demoAccounts.find((item) => item.email === value);
    void enter(known || { email: value, name: value.split('@')[0].slice(0, 40), key: 'students-1' });
  }

  return (
    <View style={[styles.screen, { backgroundColor: p.paper, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 16 }]}>
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.line }]}>
        <View style={styles.lockup}>
          <View style={[styles.mark, { borderColor: p.purple }]}>
            <Text style={[styles.markText, { color: p.purple }]}>M</Text>
          </View>
          <Text style={[styles.word, { color: p.ink }]}>Mentro</Text>
        </View>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Unesi email"
          placeholderTextColor={p.soft}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          editable={!busy}
          onSubmitEditing={submit}
          accessibilityLabel="Unesi email"
          style={[styles.input, { color: p.ink, borderColor: p.line, backgroundColor: p.paper }]}
        />
        {message ? <Text style={{ color: p.danger }}>{message}</Text> : null}
        {error ? (
          <PressableScale accessibilityRole="button" onPress={clearError}>
            <Text style={{ color: p.danger }}>{error}</Text>
          </PressableScale>
        ) : null}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Nastavi sa Google"
          disabled={busy || loading}
          onPress={() => void enter(demoAccounts[0])}
          style={[styles.google, { borderColor: p.line }]}
        >
          <Text style={[styles.googleText, { color: p.ink }]}>Nastavi sa Google</Text>
        </PressableScale>
        {accounts.length > 0 ? (
          <View style={styles.again}>
            <Text style={{ color: p.soft }}>Prijavi se ponovo</Text>
            {accounts.map((account) => (
              <PressableScale
                key={account.email}
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void enter(account)}
                style={[styles.account, { borderColor: p.line }]}
              >
                <Text style={{ color: p.ink, fontWeight: '600' }}>{account.name}</Text>
              </PressableScale>
            ))}
          </View>
        ) : null}
        {loading ? <ActivityIndicator color={p.purple} /> : null}
        {!loading && !data ? (
          <PressableScale accessibilityRole="button" onPress={() => void reload()} style={[styles.google, { borderColor: p.line }]}>
            <Text style={{ color: p.ink, fontWeight: '700' }}>Pokušaj ponovo</Text>
          </PressableScale>
        ) : null}
      </View>
      <TextInput
        value={address}
        onChangeText={setAddress}
        onEndEditing={() => void setBaseUrl(address)}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Adresa servera"
        style={[styles.server, { color: p.soft, borderColor: p.line }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, justifyContent: 'center', gap: 18 },
  card: { borderRadius: 28, borderWidth: 1, padding: 22, gap: 14 },
  lockup: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 6 },
  mark: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 18, fontWeight: '800' },
  word: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 16 },
  google: { minHeight: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  googleText: { fontWeight: '700', fontSize: 16 },
  again: { gap: 8 },
  account: { minHeight: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  server: { minHeight: 40, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 13 },
});
