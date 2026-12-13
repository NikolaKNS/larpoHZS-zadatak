import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { formatDate, portfolioNotice, statuses, unavailable } from '../labels';
import { useKorak } from '../state';
import { byId, type Application } from '../types';
import { Button, Faces, Frame, Panel, Tag, Title } from '../ui';
import { colors } from '../theme';

export function ApplicationsScreen() {
  const { data, run } = useKorak();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  const { applications } = data;

  return (
    <Frame>
      <Title>Moje prijave</Title>
      {applications.length === 0 ? (
        <Panel>
          <Text style={styles.empty}>Još nema prijava.</Text>
          <Button label="Pronađi priliku" onPress={() => navigation.navigate('Otkrij')} />
        </Panel>
      ) : (
        applications.map((application) => (
          <ApplicationCard
            key={application.id}
            application={application}
            onRoom={(roomId) => navigation.navigate('Room', { roomId })}
            onRun={run}
          />
        ))
      )}
    </Frame>
  );
}

function ApplicationCard({
  application,
  onRoom,
  onRun,
}: {
  application: Application;
  onRoom: (roomId: number) => void;
  onRun: ReturnType<typeof useKorak>['run'];
}) {
  const { data } = useKorak();
  if (!data) return null;
  const offer = byId(data.offers, application.offerId);
  if (!offer) return null;
  const invited = application.status === 'invited';
  const recipient = invited && data.me.id === application.partnerId;
  const withdraw = invited ? (recipient ? 'Odbij poziv' : 'Povuci poziv') : 'Povuci prijavu';
  const company = byId(data.companies, offer.companyId)?.name || 'Kompanija';
  const blocked = unavailable(offer);
  const inviteNote =
    blocked ||
    (offer.left < 2
      ? 'Nema dovoljno mesta za par.'
      : `${recipient ? `Poziv šalje ${byId(data.students, application.studentId)?.name}` : `Poziv treba da potvrdi ${byId(data.students, application.partnerId)?.name}`} · Rok za potvrdu je ${formatDate(offer.deadline)}. Do potvrde mesta nisu rezervisana.`);

  return (
    <Panel>
      <View style={styles.row}>
        <Faces
          people={[application.studentId, application.partnerId]
            .map((id) => byId(data.students, id))
            .filter((person): person is NonNullable<typeof person> => !!person)}
        />
        <Tag label={statuses[application.status]} tone={application.status} />
      </View>
      <Text style={styles.heading}>{offer.title}</Text>
      <Text style={styles.meta}>
        {company} · {offer.schedule} · {offer.location}
      </Text>
      {invited ? <Text style={styles.notice}>{inviteNote}</Text> : null}
      {application.answer ? <Text style={styles.answer}>{application.answer}</Text> : null}
      {application.feedback ? <Text style={styles.meta}>Savet kompanije · {application.feedback}</Text> : null}
      {application.shareNotes && application.status === 'submitted' ? (
        <Button
          kind="secondary"
          label="Prekini deljenje zapažanja"
          onPress={() => void onRun({ action: 'revoke', id: application.id })}
        />
      ) : null}
      {application.roomId ? (
        <Button label="Termin i razgovor" onPress={() => onRoom(application.roomId!)} />
      ) : null}
      {recipient && !blocked && offer.left >= 2 ? (
        <>
          <Text style={styles.meta}>{portfolioNotice}</Text>
          <Button label="Potvrdi prijavu" onPress={() => void onRun({ action: 'confirm', id: application.id })} />
        </>
      ) : null}
      {['submitted', 'registered', 'invited'].includes(application.status) ? (
        <Button
          kind="secondary"
          label={withdraw}
          onPress={() =>
            Alert.alert(withdraw, `${withdraw} za „${offer.title}“?`, [
              { text: 'Otkaži', style: 'cancel' },
              {
                text: withdraw,
                style: 'destructive',
                onPress: () => void onRun({ action: 'withdraw', id: application.id }),
              },
            ])
          }
        />
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 16, color: colors.ink },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  team: { fontWeight: '700', color: colors.ink, flex: 1 },
  heading: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  meta: { color: colors.soft, lineHeight: 20 },
  answer: { color: colors.ink, lineHeight: 22 },
  notice: {
    backgroundColor: colors.pale,
    color: colors.ink,
    borderRadius: 14,
    padding: 12,
    overflow: 'hidden',
    lineHeight: 20,
  },
});
