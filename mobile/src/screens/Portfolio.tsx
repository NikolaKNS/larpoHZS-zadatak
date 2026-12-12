import { StyleSheet, Text, View } from 'react-native';
import { formatDate } from '../labels';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId } from '../types';
import { Button, Eyebrow, Frame, Panel, Tag, Title } from '../ui';

export function PortfolioScreen() {
  const { data, setPicking } = useKorak();
  const p = usePalette();
  if (!data) return null;
  const work = data.applications.filter(
    (application) => application.answer && !['withdrawn', 'invited'].includes(application.status),
  );

  return (
    <Frame>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: p.avatarBg }]}>
          <Text style={[styles.avatarText, { color: p.avatarInk }]}>{data.me.name[0]}</Text>
        </View>
        <View style={styles.heroText}>
          <Title>{data.me.name}</Title>
          <Text style={[styles.role, { color: p.soft }]}>Portfolio · učenik</Text>
        </View>
      </View>
      {data.daily ? (
        <Panel>
          <Eyebrow>Pitanje dana</Eyebrow>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: p.ink }]}>{data.daily.streak}</Text>
              <Text style={[styles.statLabel, { color: p.soft }]}>Uzastopni dani</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: p.ink }]}>{data.daily.correct}</Text>
              <Text style={[styles.statLabel, { color: p.soft }]}>Tačni odgovori</Text>
            </View>
          </View>
        </Panel>
      ) : null}
      {data.notes.map((note) => (
        <View key={note.id} style={[styles.note, { backgroundColor: p.card, borderColor: p.line }]}>
          <Text style={[styles.noteAuthor, { color: p.ink }]}>
            {byId(data.mentors, note.mentorId)?.name || 'Mentor'} · {formatDate(note.date)}
          </Text>
          <Text style={[styles.body, { color: p.ink }]}>
            {note.text || 'Mentorsko zapažanje možeš da podeliš sa kompanijom uz prijavu.'}
          </Text>
        </View>
      ))}
      {data.projects.length === 0 && work.length === 0 ? (
        <Panel index={data.notes.length}>
          <Text style={[styles.body, { color: p.ink }]}>Ovde će se čuvati tvoji projekti i rešenja.</Text>
        </Panel>
      ) : null}
      {data.projects.map((project, index) => {
        const related = data.requests.filter((request) => request.projectId === project.id);
        return (
          <Panel key={project.id} index={index}>
            <Text style={[styles.heading, { color: p.ink }]}>{project.title}</Text>
            <Text style={[styles.body, { color: p.ink }]}>{project.body}</Text>
            <Text style={[styles.strong, { color: p.ink }]}>{project.question}</Text>
            {related.map((request) =>
              byId(data.competitions, request.competitionId)?.winner === request.id ? (
                <Tag key={request.id} label="Pobednička ideja" />
              ) : null,
            )}
            {related.map((request) => {
              const room = byId(data.rooms, request.roomId);
              if (!room?.revision) return null;
              return (
                <View key={`rev-${request.id}`} style={[styles.note, { backgroundColor: p.paper, borderColor: p.line }]}>
                  <Text style={[styles.strong, { color: p.ink }]}>Izmenjeno rešenje</Text>
                  <Text style={[styles.body, { color: p.ink }]}>{room.revision}</Text>
                  <Text style={[styles.meta, { color: p.soft }]}>Obrazloženje · {room.reason}</Text>
                </View>
              );
            })}
          </Panel>
        );
      })}
      {work.map((application, index) => {
        const room = byId(data.rooms, application.roomId);
        return (
          <Panel key={application.id} index={index}>
            <Text style={[styles.heading, { color: p.ink }]}>{byId(data.offers, application.offerId)?.title || 'Prijava'}</Text>
            <Text style={[styles.body, { color: p.ink }]}>{application.answer}</Text>
            {room?.revision ? (
              <View style={[styles.note, { backgroundColor: p.paper, borderColor: p.line }]}>
                <Text style={[styles.strong, { color: p.ink }]}>Izmenjeno rešenje</Text>
                <Text style={[styles.body, { color: p.ink }]}>{room.revision}</Text>
                <Text style={[styles.meta, { color: p.soft }]}>Obrazloženje · {room.reason}</Text>
              </View>
            ) : null}
          </Panel>
        );
      })}
      <Button kind="secondary" label="Promeni demo ulogu" onPress={() => setPicking(true)} />
    </Frame>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '800' },
  heroText: { flex: 1, gap: 2 },
  role: { ...font.subhead, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statNum: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  statLabel: font.subhead,
  heading: font.title2,
  body: font.body,
  strong: { fontWeight: '700', fontSize: 17, lineHeight: 22 },
  meta: font.subhead,
  note: { borderRadius: 16, padding: 14, gap: 4, borderWidth: 1 },
  noteAuthor: { fontWeight: '700', fontSize: 15, lineHeight: 20 },
});
