import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { statuses } from '../labels';
import { useKorak } from '../state';
import { byId, type Application } from '../types';
import { ProfileBanner } from '../banner';
import { Avatar, Button, Choice, Faces, Field, Frame, Panel, PortfolioList, Tag, Title } from '../ui';
import { colors } from '../theme';

export function CompanyHome() {
  const { data } = useKorak();
  if (!data) return null;
  const mine = data.offers.filter((offer) => offer.companyId === data.me.id);

  return (
    <Frame>
      <ProfileBanner
        name={data.me.name}
        banner={byId(data.companies, data.me.id)?.banner || data.me.banner}
        headline="Kompanija"
      />
      <Title>Pristigle prijave</Title>
      <Text style={styles.lead}>Pročitaj odgovor, dodeli mentora ili odbij uz predlog.</Text>
      {mine.map((offer) => (
        <Panel key={offer.id}>
          <Text style={styles.offer}>{offer.title}</Text>
          <Text style={styles.meta}>
            {offer.left} slobodnih mesta · {offer.schedule}
          </Text>
        </Panel>
      ))}
      {data.applications.length === 0 ? (
        <Panel>
          <Text style={styles.meta}>Još nema prijava.</Text>
        </Panel>
      ) : (
        data.applications.map((application) => <ReviewCard key={application.id} application={application} />)
      )}
    </Frame>
  );
}

function ReviewCard({ application }: { application: Application }) {
  const { data, run } = useKorak();
  const [mentorId, setMentorId] = useState<number | null>(null);
  const [declining, setDeclining] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [openNotes, setOpenNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const offer = byId(data.offers, application.offerId);
  if (!offer) return null;
  const mentors = data.mentors.filter((mentor) => mentor.companyId === data.me.id);
  const team = [application.studentId, application.partnerId]
    .filter((id): id is number => !!id)
    .map((id) => byId(data.students, id))
    .filter((person): person is NonNullable<typeof person> => !!person);

  async function act(body: Parameters<typeof run>[0]) {
    if (busy) return;
    setBusy(true);
    await run(body);
    setBusy(false);
  }

  return (
    <Panel>
      <View style={styles.row}>
        <Faces people={team} />
        <Tag label={statuses[application.status]} tone={application.status} />
      </View>
      <Text style={styles.offer}>{offer.title}</Text>
      {application.answer ? <Text style={styles.answer}>{application.answer}</Text> : null}
      <PortfolioList portfolios={application.portfolios} students={data.students} />
      {application.feedback ? <Text style={styles.meta}>Savet kompanije · {application.feedback}</Text> : null}
      {(application.attachment || (application.notes && application.notes.length > 0)) && (
        <View style={styles.block}>
          <Button kind="secondary" label={openNotes ? 'Sakrij priloge' : 'Prilozi uz rešenje'} onPress={() => setOpenNotes((value) => !value)} />
          {openNotes && application.attachment ? (
            <View style={styles.note}>
              <Text style={styles.team}>{application.attachment.title}</Text>
              <Text style={styles.answer}>{application.attachment.body}</Text>
              {application.attachment.revision ? <Text style={styles.meta}>{application.attachment.revision}</Text> : null}
            </View>
          ) : null}
          {openNotes
            ? application.notes?.map((note) => (
                <View key={note.id} style={styles.note}>
                  <Faces
                    people={[byId(data.mentors, note.mentorId)].filter(
                      (person): person is NonNullable<typeof person> => !!person,
                    )}
                  />
                  {note.text ? <Text style={styles.answer}>{note.text}</Text> : null}
                </View>
              ))
            : null}
        </View>
      )}
      {application.status === 'submitted' ? (
        <View style={styles.block}>
          <Text style={styles.label}>Mentor</Text>
          <View style={styles.wrap}>
            {mentors.map((mentor) => (
              <Choice
                key={mentor.id}
                label={mentor.available ? mentor.name : `${mentor.name} · Nema termina`}
                selected={mentorId === mentor.id}
                disabled={!mentor.available || busy}
                onPress={() => setMentorId(mentor.id)}
              />
            ))}
          </View>
          <Button
            label="Prihvati"
            disabled={!mentorId || busy}
            onPress={() => void act({ action: 'accept', id: application.id, mentorId: mentorId || undefined })}
          />
          <Button kind="secondary" label={declining ? 'Sakrij predlog' : 'Odbij uz predlog'} onPress={() => setDeclining((value) => !value)} />
          {declining ? (
            <>
              <Field label="Predlog" value={feedback} onChangeText={setFeedback} multiline />
              <Button
                kind="danger"
                label="Odbij"
                disabled={busy || !feedback.trim()}
                onPress={() => void act({ action: 'decline', id: application.id, feedback: feedback.trim() })}
              />
            </>
          ) : null}
        </View>
      ) : null}
      {application.delivered ? (
        <Text style={styles.done}>Pogodnost je uručena</Text>
      ) : ['accepted', 'registered'].includes(application.status) ? (
        <Button label="Označi pogodnost kao uručenu" onPress={() => void act({ action: 'deliver', id: application.id })} />
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  lead: { color: colors.soft, fontSize: 16, lineHeight: 22, marginTop: -6 },
  offer: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  meta: { color: colors.soft, lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  team: { fontWeight: '700', color: colors.ink, flex: 1 },
  answer: { color: colors.ink, lineHeight: 22 },
  block: { gap: 8 },
  label: { fontWeight: '700', color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { backgroundColor: colors.paper, borderRadius: 14, padding: 12, gap: 4 },
  done: { fontWeight: '800', color: colors.greenInk },
});
