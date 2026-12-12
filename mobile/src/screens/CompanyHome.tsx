import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { hapticSuccess, hapticWarning } from '../haptics';
import { statuses } from '../labels';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId, type Application } from '../types';
import { Button, Choice, Field, Frame, Panel, Tag, Title } from '../ui';

export function CompanyHome() {
  const { data } = useKorak();
  const p = usePalette();
  if (!data) return null;
  const mine = data.offers.filter((offer) => offer.companyId === data.me.id);

  return (
    <Frame>
      <Title>Pristigle prijave</Title>
      <Text style={[styles.lead, { color: p.soft }]}>Pročitaj odgovor, dodeli mentora ili odbij uz predlog.</Text>
      {mine.map((offer, index) => (
        <Panel key={offer.id} index={index}>
          <Text style={[styles.offer, { color: p.ink }]}>{offer.title}</Text>
          <Text style={[styles.meta, { color: p.soft }]}>
            {offer.left} slobodnih mesta · {offer.schedule}
          </Text>
        </Panel>
      ))}
      {data.applications.length === 0 ? (
        <Panel>
          <Text style={[styles.meta, { color: p.soft }]}>Još nema prijava.</Text>
        </Panel>
      ) : (
        data.applications.map((application, index) => (
          <ReviewCard key={application.id} index={index} application={application} />
        ))
      )}
    </Frame>
  );
}

function ReviewCard({ application, index }: { application: Application; index: number }) {
  const { data, run } = useKorak();
  const p = usePalette();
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
    .map((id) => byId(data.students, id)?.name || 'Učenik')
    .join(' i ');

  async function act(body: Parameters<typeof run>[0]) {
    if (busy) return false;
    setBusy(true);
    const ok = await run(body);
    setBusy(false);
    return ok;
  }

  return (
    <Panel index={index}>
      <View style={styles.row}>
        <Text style={[styles.team, { color: p.ink }]}>{team}</Text>
        <Tag label={statuses[application.status]} tone={application.status} />
      </View>
      <Text style={[styles.offer, { color: p.ink }]}>{offer.title}</Text>
      {application.answer ? <Text style={[styles.answer, { color: p.ink }]}>{application.answer}</Text> : null}
      {application.feedback ? <Text style={[styles.meta, { color: p.soft }]}>Savet kompanije · {application.feedback}</Text> : null}
      {(application.attachment || (application.notes && application.notes.length > 0)) && (
        <View style={styles.block}>
          <Button kind="secondary" label={openNotes ? 'Sakrij priloge' : 'Prilozi uz rešenje'} onPress={() => setOpenNotes((value) => !value)} />
          {openNotes && application.attachment ? (
            <View style={[styles.note, { backgroundColor: p.paper }]}>
              <Text style={[styles.team, { color: p.ink }]}>{application.attachment.title}</Text>
              <Text style={[styles.answer, { color: p.ink }]}>{application.attachment.body}</Text>
              {application.attachment.revision ? (
                <Text style={[styles.meta, { color: p.soft }]}>{application.attachment.revision}</Text>
              ) : null}
            </View>
          ) : null}
          {openNotes
            ? application.notes?.map((note) => (
                <View key={note.id} style={[styles.note, { backgroundColor: p.paper }]}>
                  <Text style={[styles.team, { color: p.ink }]}>{byId(data.mentors, note.mentorId)?.name}</Text>
                  {note.text ? <Text style={[styles.answer, { color: p.ink }]}>{note.text}</Text> : null}
                </View>
              ))
            : null}
        </View>
      )}
      {application.status === 'submitted' ? (
        <View style={styles.block}>
          <Text style={[styles.label, { color: p.ink }]}>Mentor</Text>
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
            onPress={() =>
              void act({ action: 'accept', id: application.id, mentorId: mentorId || undefined }).then((ok) => {
                if (ok) void hapticSuccess();
              })
            }
          />
          <Button kind="secondary" label={declining ? 'Sakrij predlog' : 'Odbij uz predlog'} onPress={() => setDeclining((value) => !value)} />
          {declining ? (
            <>
              <Field label="Predlog" value={feedback} onChangeText={setFeedback} multiline />
              <Button
                kind="danger"
                label="Odbij"
                disabled={busy || !feedback.trim()}
                onPress={() =>
                  void act({ action: 'decline', id: application.id, feedback: feedback.trim() }).then((ok) => {
                    if (ok) void hapticWarning();
                  })
                }
              />
            </>
          ) : null}
        </View>
      ) : null}
      {application.delivered ? (
        <Text style={[styles.done, { color: p.greenInk }]}>Pogodnost je uručena</Text>
      ) : ['accepted', 'registered'].includes(application.status) ? (
        <Button
          label="Označi pogodnost kao uručenu"
          onPress={() =>
            void act({ action: 'deliver', id: application.id }).then((ok) => {
              if (ok) void hapticSuccess();
            })
          }
        />
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  lead: { ...font.body, marginTop: -6 },
  offer: font.title2,
  meta: font.subhead,
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  team: { fontWeight: '700', flex: 1, fontSize: 17, lineHeight: 22 },
  answer: font.body,
  block: { gap: 8 },
  label: { fontWeight: '600', fontSize: 15, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { borderRadius: 14, padding: 12, gap: 4 },
  done: { fontWeight: '800', fontSize: 17, lineHeight: 22 },
});
