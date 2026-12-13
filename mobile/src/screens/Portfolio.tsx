import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatDate } from '../labels';
import { useKorak } from '../state';
import { byId } from '../types';
import { Button, Eyebrow, Frame, Panel, Tag, Title } from '../ui';
import { colors } from '../theme';
import { StudentProfile } from './StudentProfile';

export function PortfolioScreen() {
  const { data, setPicking } = useKorak();
  if (!data) return null;
  const work = data.applications.filter(
    (application) => application.answer && !['withdrawn', 'invited'].includes(application.status),
  );

  return (
    <Frame>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{data.me.name[0]}</Text>
        </View>
        <View style={styles.heroText}>
          <Title>{data.me.name}</Title>
          <Text style={styles.role}>Portfolio · učenik</Text>
        </View>
      </View>
      {data.profile ? <StudentProfile key={data.me.key} profile={data.profile} /> : null}
      {data.daily ? (
        <Panel>
          <Eyebrow>Pitanje dana</Eyebrow>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <View style={styles.statValue}>
                <Ionicons
                  name={data.daily.streak > 0 ? 'flame' : 'flame-outline'}
                  size={22}
                  color="#e25b12"
                />
                <Text style={styles.statNum}>{data.daily.streak}</Text>
              </View>
              <Text style={styles.statLabel}>Uzastopni dani</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{data.daily.correct}</Text>
              <Text style={styles.statLabel}>Tačni odgovori</Text>
            </View>
          </View>
        </Panel>
      ) : null}
      {data.notes.map((note) => (
        <View key={note.id} style={styles.note}>
          <Text style={styles.noteAuthor}>
            {byId(data.mentors, note.mentorId)?.name || 'Mentor'} · {formatDate(note.date)}
          </Text>
          <Text style={styles.body}>
            {note.text || 'Mentorsko zapažanje možeš da podeliš sa kompanijom uz prijavu.'}
          </Text>
        </View>
      ))}
      {data.projects.length === 0 && work.length === 0 ? (
        <Panel>
          <Text style={styles.body}>Ovde će se čuvati tvoje ideje i rešenja.</Text>
        </Panel>
      ) : null}
      {data.projects.map((project) => {
        const related = data.requests.filter((request) => request.projectId === project.id);
        return (
          <Panel key={project.id}>
            <Text style={styles.heading}>{project.title}</Text>
            <Text style={styles.body}>{project.body}</Text>
            <Text style={styles.strong}>{project.question}</Text>
            {related.map((request) =>
              byId(data.competitions, request.competitionId)?.winner === request.id ? (
                <Tag key={request.id} label="Pobednička ideja" />
              ) : null,
            )}
            {related.map((request) => {
              const room = byId(data.rooms, request.roomId);
              if (!room?.revision) return null;
              return (
                <View key={`rev-${request.id}`} style={styles.note}>
                  <Text style={styles.strong}>Izmenjeno rešenje</Text>
                  <Text style={styles.body}>{room.revision}</Text>
                  <Text style={styles.meta}>Obrazloženje · {room.reason}</Text>
                </View>
              );
            })}
          </Panel>
        );
      })}
      {work.map((application) => {
        const room = byId(data.rooms, application.roomId);
        return (
          <Panel key={application.id}>
            <Text style={styles.heading}>{byId(data.offers, application.offerId)?.title || 'Prijava'}</Text>
            <Text style={styles.body}>{application.answer}</Text>
            {room?.revision ? (
              <View style={styles.note}>
                <Text style={styles.strong}>Izmenjeno rešenje</Text>
                <Text style={styles.body}>{room.revision}</Text>
                <Text style={styles.meta}>Obrazloženje · {room.reason}</Text>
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
    backgroundColor: colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.avatarInk, fontSize: 28, fontWeight: '800' },
  heroText: { flex: 1, gap: 2 },
  role: { color: colors.soft, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statNum: { fontSize: 28, fontWeight: '800', color: colors.ink },
  statLabel: { color: colors.soft, fontSize: 14 },
  heading: { fontSize: 22, fontWeight: '800', color: colors.ink },
  body: { color: colors.ink, lineHeight: 22 },
  strong: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.soft },
  note: { backgroundColor: colors.white, borderRadius: 16, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.line },
  noteAuthor: { fontWeight: '700', color: colors.ink },
});
