import { StyleSheet, Text, View } from 'react-native';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId } from '../types';
import { Button, Frame, Panel, Title } from '../ui';

export function RoleHome() {
  const { data, setPicking } = useKorak();
  const p = usePalette();
  if (!data) return null;
  const mentor = data.me.role === 'mentors' ? byId(data.mentors, data.me.id) : undefined;
  const company = mentor ? byId(data.companies, mentor.companyId) : undefined;
  const detail =
    data.me.role === 'mentors'
      ? `${mentor?.specialty || 'Mentor'} · ${company?.name || 'Kompanija'}`
      : 'Kompanija';
  const copy =
    data.me.role === 'mentors'
      ? 'Vidiš dodeljene timove, potvrđuješ predloženi termin i pišeš u sobi za razgovor.'
      : 'Pregledaš prijave, dodeljuješ mentora i odlučuješ ko nastavlja.';

  return (
    <Frame>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: p.avatarBg }]}>
          <Text style={[styles.avatarText, { color: p.avatarInk }]}>{data.me.name[0]}</Text>
        </View>
        <Title>{data.me.name}</Title>
        <Text style={[styles.detail, { color: p.soft }]}>{detail}</Text>
      </View>
      <Panel>
        <Text style={[styles.body, { color: p.ink }]}>{copy}</Text>
        <Button label="Promeni demo ulogu" onPress={() => setPicking(true)} />
      </Panel>
      <Text style={[styles.footer, { color: p.footer }]}>Lokalna proba sa izmišljenim timovima.</Text>
    </Frame>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'flex-start', gap: 6 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarText: { fontSize: 28, fontWeight: '800' },
  detail: { ...font.body, fontWeight: '600' },
  body: font.body,
  footer: { textAlign: 'center', fontSize: 12, lineHeight: 16 },
});
