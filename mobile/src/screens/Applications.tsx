import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { hapticSuccess, hapticWarning } from '../haptics';
import { formatDate, names, statuses, unavailable } from '../labels';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId, type Application } from '../types';
import { Button, Frame, Panel, Tag, Title } from '../ui';

export function ApplicationsScreen() {
  const { data, run } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  const { applications } = data;

  return (
    <Frame>
      <Title>Moje prijave</Title>
      {applications.length === 0 ? (
        <Panel>
          <Text style={[styles.empty, { color: p.ink }]}>Još nema prijava.</Text>
          <Button label="Pronađi priliku" onPress={() => navigation.navigate('Tabs', { screen: 'Pocetna' })} />
        </Panel>
      ) : (
        applications.map((application, index) => (
          <ApplicationCard
            key={application.id}
            index={index}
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
  index,
  onRoom,
  onRun,
}: {
  application: Application;
  index: number;
  onRoom: (roomId: number) => void;
  onRun: ReturnType<typeof useKorak>['run'];
}) {
  const { data } = useKorak();
  const p = usePalette();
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
    <Panel index={index}>
      <View style={styles.row}>
        <Text style={[styles.team, { color: p.ink }]}>
          {names(data.students, [application.studentId, application.partnerId])}
        </Text>
        <Tag label={statuses[application.status]} tone={application.status} />
      </View>
      <Text style={[styles.heading, { color: p.ink }]}>{offer.title}</Text>
      <Text style={[styles.meta, { color: p.soft }]}>
        {company} · {offer.schedule} · {offer.location}
      </Text>
      {invited ? <Text style={[styles.notice, { backgroundColor: p.pale, color: p.ink }]}>{inviteNote}</Text> : null}
      {application.answer ? <Text style={[styles.answer, { color: p.ink }]}>{application.answer}</Text> : null}
      {application.feedback ? (
        <Text style={[styles.meta, { color: p.soft }]}>Savet kompanije · {application.feedback}</Text>
      ) : null}
      {application.shareNotes && application.status === 'submitted' ? (
        <Button
          kind="secondary"
          label="Prekini deljenje zapažanja"
          onPress={() =>
            void onRun({ action: 'revoke', id: application.id }).then((ok) => {
              if (ok) void hapticSuccess();
            })
          }
        />
      ) : null}
      {application.roomId ? (
        <Button label="Termin i razgovor" onPress={() => onRoom(application.roomId!)} />
      ) : null}
      {recipient && !blocked && offer.left >= 2 ? (
        <Button
          label="Potvrdi prijavu"
          onPress={() =>
            void onRun({ action: 'confirm', id: application.id }).then((ok) => {
              if (ok) void hapticSuccess();
            })
          }
        />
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
                onPress: () =>
                  void onRun({ action: 'withdraw', id: application.id }).then((ok) => {
                    if (ok) void hapticWarning();
                  }),
              },
            ])
          }
        />
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  empty: font.body,
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  team: { fontWeight: '700', flex: 1, fontSize: 17, lineHeight: 22 },
  heading: font.title2,
  meta: { ...font.subhead },
  answer: font.body,
  notice: {
    borderRadius: 14,
    padding: 12,
    overflow: 'hidden',
    ...font.subhead,
  },
});
