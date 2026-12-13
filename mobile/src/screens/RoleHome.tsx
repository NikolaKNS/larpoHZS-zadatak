import { StyleSheet, Text } from 'react-native';
import { useKorak } from '../state';
import { byId } from '../types';
import { ProfileBanner } from '../banner';
import { Button, Frame, Panel } from '../ui';
import { colors } from '../theme';

export function RoleHome() {
  const { data, setPicking } = useKorak();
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
      <ProfileBanner
        name={data.me.name}
        photo={data.me.photo}
        banner={data.me.role === 'companies' ? byId(data.companies, data.me.id)?.banner || data.me.banner : data.me.banner}
        headline={detail}
        allowPhoto={data.me.role === 'mentors'}
      />
      <Panel>
        <Text style={styles.body}>{copy}</Text>
        <Button label="Promeni demo ulogu" onPress={() => setPicking(true)} />
      </Panel>
      <Text style={styles.footer}>Lokalna proba sa izmišljenim timovima.</Text>
    </Frame>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'flex-start', gap: 6 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarText: { fontSize: 28, fontWeight: '800', color: colors.avatarInk },
  detail: { color: colors.soft, fontWeight: '600', fontSize: 16 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 22 },
  footer: { textAlign: 'center', color: '#737184', fontSize: 12 },
});
