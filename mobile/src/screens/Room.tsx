import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { formatDate } from '../labels';
import { useKorak } from '../state';
import { byId } from '../types';
import { Avatar, BackLink, BrandBar, Button, Choice, Faces, Field, Frame, Panel, PortfolioList, Tag } from '../ui';
import { colors } from '../theme';

type RoomRoute = RouteProp<{ Room: { roomId: number } }, 'Room'>;

export function RoomScreen() {
  const route = useRoute<RoomRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { data, run } = useKorak();
  const room = data ? byId(data.rooms, route.params.roomId) : undefined;
  const [time, setTime] = useState('');
  const [text, setText] = useState('');
  const [revision, setRevision] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [noteFor, setNoteFor] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  if (!data || !room) {
    return (
      <Frame>
        <BackLink onPress={() => navigation.goBack()} />
        <Panel>
          <Text style={styles.heading}>Soba nije pronađena</Text>
          <Text style={styles.body}>Osveži listu. Termin postoji samo za učesnike i mentora.</Text>
        </Panel>
      </Frame>
    );
  }

  const mentor = byId(data.mentors, room.mentorId);
  const student = data.me.role === 'students';
  const free = mentor?.free ?? [];
  const selected = free.includes(time) ? time : room.time ? '' : free[0] || '';

  async function act(body: Parameters<typeof run>[0]) {
    if (busy) return;
    setBusy(true);
    const ok = await run(body);
    setBusy(false);
    return ok;
  }

  return (
    <View style={styles.screen}>
      <BrandBar />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
      <BackLink onPress={() => navigation.goBack()} label="Nazad" />
      <Text style={styles.pageTitle}>Termin i razgovor</Text>
      <Panel>
        <Text style={styles.heading}>{room.title}</Text>
        <Text style={styles.body}>{room.body}</Text>
        {!student ? <PortfolioList portfolios={room.portfolios} students={data.students} /> : null}
        <Text style={styles.meta}>Tim</Text>
        <Faces
          people={room.students
            .map((id) => byId(data.students, id))
            .filter((person): person is NonNullable<typeof person> => !!person)}
        />
        <View style={styles.person}>
          <Text style={styles.mentor}>Mentor</Text>
          <Avatar name={mentor?.name || 'Mentor'} photo={mentor?.photo} size={28} />
          <Text style={styles.mentor}>{mentor?.name || 'Mentor'}</Text>
        </View>
        {mentor ? <Text style={styles.meta}>{mentor.specialty}</Text> : null}
        {room.time ? (
          <Tag
            label={`${room.time} · ${room.confirmed ? 'Potvrđeno' : 'Predloženo'}`}
            tone={room.confirmed ? 'confirmed' : 'proposed'}
          />
        ) : null}
        {room.revision ? (
          <View style={styles.revision}>
            <Text style={styles.mentor}>Izmenjeno rešenje</Text>
            <Text style={styles.body}>{room.revision}</Text>
            <Text style={styles.meta}>Obrazloženje · {room.reason}</Text>
          </View>
        ) : null}
        {!room.confirmed && student ? (
          <View style={styles.block}>
            <Text style={styles.label}>Slobodni termini</Text>
            {free.length > 0 ? (
              <View style={styles.wrap}>
                {free.map((slot) => (
                  <Choice key={slot} label={slot} selected={selected === slot} onPress={() => setTime(slot)} />
                ))}
              </View>
            ) : (
              <Text style={styles.meta}>Nema slobodnih termina.</Text>
            )}
            <Button
              label={room.time ? 'Promeni termin' : 'Predloži termin'}
              disabled={busy || !selected}
              onPress={() => void act({ action: 'book', id: room.id, time: selected })}
            />
          </View>
        ) : null}
        {!room.confirmed && !student ? (
          room.time ? (
            <Button label="Potvrdi termin" disabled={busy} onPress={() => void act({ action: 'approve', id: room.id })} />
          ) : (
            <Text style={styles.meta}>Čeka se predlog termina.</Text>
          )
        ) : null}
      </Panel>
      {room.confirmed ? (
        <Panel>
          <Text style={styles.heading}>Razgovor</Text>
          {room.messages.length === 0 ? <Text style={styles.meta}>Još nema poruka.</Text> : null}
          {room.messages.map((message, index) => {
            const mine = message.author === data.me.name;
            return (
              <View key={`${message.date}-${index}`} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <View style={styles.person}>
                  <Avatar
                    name={message.author}
                    photo={
                      data.students.find((person) => person.name === message.author)?.photo ||
                      data.mentors.find((person) => person.name === message.author)?.photo
                    }
                    size={24}
                  />
                  <Text style={styles.author}>{message.author}</Text>
                </View>
                <Text style={styles.body}>{message.text}</Text>
                <Text style={styles.time}>{formatDate(message.date)}</Text>
              </View>
            );
            })}
        </Panel>
      ) : null}
      {room.confirmed && student && !room.revision ? (
        <Panel>
          <Text style={styles.heading}>Izmena rešenja</Text>
          <Field label="Izmenjeno rešenje" value={revision} onChangeText={setRevision} multiline />
          <Field label="Zašto?" value={reason} onChangeText={setReason} multiline />
          <Button
            label="Sačuvaj u portfolio"
            disabled={busy || !revision.trim() || !reason.trim()}
            onPress={() =>
              void act({
                action: 'revise',
                id: room.id,
                revision: revision.trim(),
                reason: reason.trim(),
              })
            }
          />
        </Panel>
      ) : null}
      {room.confirmed && !student && room.revision
        ? room.students.map((studentId) => {
            const existing = data.notes.filter((item) => item.roomId === room.id && item.studentId === studentId);
            return (
              <Panel key={studentId}>
                <Text style={styles.heading}>{byId(data.students, studentId)?.name || 'Učenik'}</Text>
                {existing.length > 0 ? (
                  existing.map((item) => (
                    <View key={item.id} style={styles.revision}>
                      <Text style={styles.meta}>{formatDate(item.date)}</Text>
                      <Text style={styles.body}>{item.text}</Text>
                    </View>
                  ))
                ) : (
                  <View style={styles.block}>
                    <Field
                      label="Zapažanje"
                      value={noteFor === studentId ? note : ''}
                      onChangeText={(value) => {
                        setNoteFor(studentId);
                        setNote(value);
                      }}
                      multiline
                    />
                    <Button
                      label="Sačuvaj zapažanje"
                      disabled={busy || noteFor !== studentId || !note.trim()}
                      onPress={() =>
                        void act({
                          action: 'note',
                          id: room.id,
                          studentId,
                          text: note.trim(),
                        }).then((ok) => {
                          if (ok) setNote('');
                        })
                      }
                    />
                  </View>
                )}
              </Panel>
            );
          })
        : null}
      </ScrollView>
      {room.confirmed ? (
        <View style={styles.composer}>
          <Field label="Poruka" value={text} onChangeText={setText} multiline compact maxLength={1200} />
          <Button
            label="Pošalji"
            disabled={busy || !text.trim()}
            onPress={() =>
              void act({ action: 'message', id: room.id, text: text.trim() }).then((ok) => {
                if (ok) setText('');
              })
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  scroll: { padding: 16, paddingBottom: 24, gap: 14 },
  composer: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  pageTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  heading: { fontSize: 22, fontWeight: '800', color: colors.ink },
  body: { color: colors.ink, lineHeight: 22 },
  meta: { color: colors.soft, lineHeight: 20 },
  mentor: { fontWeight: '700', color: colors.ink },
  block: { gap: 8 },
  label: { fontWeight: '700', color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  revision: { backgroundColor: colors.paper, borderRadius: 14, padding: 12, gap: 4 },
  bubble: { borderRadius: 16, padding: 12, gap: 4, maxWidth: '100%' },
  mine: { backgroundColor: colors.pale, alignSelf: 'flex-end' },
  theirs: { backgroundColor: colors.paper, alignSelf: 'flex-start' },
  author: { fontWeight: '700', color: colors.ink },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { color: colors.soft, fontSize: 12 },
});
