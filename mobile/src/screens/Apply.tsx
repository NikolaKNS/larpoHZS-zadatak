import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { formatDate, kinds, portfolioNotice, statuses, unavailable } from '../labels';
import { useKorak } from '../state';
import { byId } from '../types';
import { BackLink, Button, Choice, Eyebrow, Field, Frame, Monogram, Muted, Panel, Title } from '../ui';
import { colors } from '../theme';

type ApplyRoute = RouteProp<{ Apply: { offerId: number } }, 'Apply'>;

export function ApplyScreen() {
  const route = useRoute<ApplyRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { data, run } = useKorak();
  const offer = data ? byId(data.offers, route.params.offerId) : undefined;
  const [answer, setAnswer] = useState('');
  const [partner, setPartner] = useState<number | null>(null);
  const [project, setProject] = useState<number | null>(null);
  const [share, setShare] = useState(false);
  const [sending, setSending] = useState(false);
  const [tried, setTried] = useState(false);

  if (!data || !offer) {
    return (
      <Frame>
        <BackLink onPress={() => navigation.goBack()} label="Otkrij" />
        <Panel>
          <Title>Prilika nije pronađena</Title>
        </Panel>
      </Frame>
    );
  }

  const company = byId(data.companies, offer.companyId);
  const host = company?.name || 'Kompanija';
  const current = data.applications.find(
    (application) => application.offerId === offer.id && application.status !== 'withdrawn',
  );
  const closed = unavailable(offer);
  const prior = data.applications.filter(
    (application) => application.answer && !application.partnerId && application.status !== 'withdrawn',
  );
  const missing = offer.selective && !answer.trim();
  const offerId = offer.id;
  const selective = offer.selective;

  async function submit() {
    setTried(true);
    if (missing || sending) return;
    setSending(true);
    const ok = await run({
      action: 'apply',
      id: offerId,
      ...(answer.trim() ? { answer: answer.trim() } : {}),
      ...(partner ? { partner } : {}),
      ...(project ? { project } : {}),
      ...(share ? { shareNotes: true } : {}),
    });
    setSending(false);
    if (!ok) return;
    navigation.goBack();
    navigation.navigate('Prijave');
  }

  return (
    <Frame>
      <BackLink onPress={() => navigation.goBack()} label="Otkrij" />
      <Panel>
        <View style={styles.hostRow}>
          <Monogram name={host} />
          <Eyebrow>{`${host} · ${kinds[offer.kind]}`}</Eyebrow>
        </View>
        {company?.website ? (
          <Text style={styles.site} onPress={() => Linking.openURL(company.website!).catch(() => {})}>
            Sajt kompanije
          </Text>
        ) : null}
        <Title>{offer.title}</Title>
        <Muted>{offer.description}</Muted>
        <Text style={styles.meta}>
          {offer.location} · {offer.schedule}
        </Text>
        <Text style={styles.benefit}>{offer.benefit}</Text>
        <Muted>
          {offer.eligibility ? `${offer.eligibility} · ` : ''}Prijave do {formatDate(offer.deadline)} (Beograd)
        </Muted>
        {current ? (
          <Button
            label={statuses[current.status]}
            onPress={() => navigation.navigate('Prijave')}
          />
        ) : closed ? (
          <Text style={styles.notice}>{closed}</Text>
        ) : (
          <View style={styles.form}>
            <Field
              label={offer.question || 'Napomena (opciono)'}
              value={answer}
              onChangeText={setAnswer}
              multiline
              placeholder={offer.selective ? 'Napiši kratak odgovor' : 'Opciono'}
            />
            {tried && missing ? <Text style={styles.warn}>Odgovor je obavezan.</Text> : null}
            {offer.pairs && offer.left >= 2 ? (
              <View style={styles.block}>
                <Text style={styles.label}>Prijava u paru</Text>
                <View style={styles.wrap}>
                  <Choice label="Samostalno" selected={!partner} onPress={() => setPartner(null)} />
                  {data.students
                    .filter((student) => student.id !== data.me.id)
                    .map((student) => (
                      <Choice
                        key={student.id}
                        label={student.name}
                        selected={partner === student.id}
                        onPress={() => setPartner(student.id)}
                      />
                    ))}
                </View>
              </View>
            ) : null}
            {offer.selective && prior.length > 0 ? (
              <View style={styles.block}>
                <Text style={styles.label}>Priloži samostalni projekat</Text>
                <View style={styles.wrap}>
                  <Choice label="Bez priloga" selected={!project} onPress={() => setProject(null)} />
                  {prior.map((application) => (
                    <Choice
                      key={application.id}
                      label={byId(data.offers, application.offerId)?.title || 'Projekat'}
                      selected={project === application.id}
                      onPress={() => setProject(application.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            {offer.selective && data.notes.length > 0 ? (
              <Choice
                label="Podeli zapažanja mentora sa kompanijom do odluke"
                selected={share}
                onPress={() => setShare((value) => !value)}
              />
            ) : null}
            <Muted>
              {partner
                ? 'Poziv čeka potvrdu druge osobe do isteka roka. Do tada mesta nisu rezervisana.'
                : selective
                  ? `${host} pregleda odgovor i bira učesnike za mentorstvo.`
                  : 'Rezervacija se potvrđuje odmah.'}
            </Muted>
            <Muted>{portfolioNotice}</Muted>
            <Button
              label={
                sending ? 'Šaljem…' : partner ? 'Pošalji poziv' : selective ? 'Pošalji prijavu' : 'Rezerviši mesto'
              }
              disabled={sending}
              onPress={() => void submit()}
            />
          </View>
        )}
      </Panel>
    </Frame>
  );
}

const styles = StyleSheet.create({
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  site: { color: colors.purple, fontWeight: '700' },
  meta: { color: colors.ink, fontSize: 15 },
  benefit: { fontWeight: '700', color: colors.ink, fontSize: 16 },
  notice: {
    backgroundColor: colors.pale,
    color: colors.ink,
    borderRadius: 14,
    padding: 14,
    overflow: 'hidden',
  },
  form: { gap: 12 },
  block: { gap: 8 },
  label: { fontWeight: '700', color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { color: colors.alert, fontWeight: '600' },
});
