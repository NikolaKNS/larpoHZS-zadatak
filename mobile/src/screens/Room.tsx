import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { hapticSuccess } from '../haptics';
import { formatDate, names } from '../labels';
import { Enter, FocusFade } from '../motion';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId } from '../types';
import { BackLink, BrandBar, Button, Choice, Field, Frame, Panel, Tag, useTabClearance } from '../ui';

type RoomRoute = RouteProp<{ Room: { roomId: number } }, 'Room'>;

export function RoomScreen() {
  const route = useRoute<RoomRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { data, run } = useKorak();
  const p = usePalette();
  const clearance = useTabClearance();
  const [header, setHeader] = useState(110);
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
          <Text style={[styles.heading, { color: p.ink }]}>Soba nije pronađena</Text>
          <Text style={[styles.body, { color: p.ink }]}>Osveži listu. Termin postoji samo za učesnike i mentora.</Text>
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
    if (ok) void hapticSuccess();
    return ok;
  }

  return (
    <FocusFade>
    <View style={[styles.screen, { backgroundColor: p.paper, paddingBottom: clearance }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: header }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
      <BackLink onPress={() => navigation.goBack()} label="Nazad" />
      <Text accessibilityRole="header" style={[styles.pageTitle, { color: p.ink }]}>Termin i razgovor</Text>
      <Panel>
        <Text style={[styles.heading, { color: p.ink }]}>{room.title}</Text>
        <Text style={[styles.body, { color: p.ink }]}>{room.body}</Text>
        <Text style={[styles.meta, { color: p.soft }]}>Tim · {names(data.students, room.students)}</Text>
        <Text style={[styles.mentor, { color: p.ink }]}>Mentor · {mentor?.name || 'Mentor'}</Text>
        {mentor ? <Text style={[styles.meta, { color: p.soft }]}>{mentor.specialty}</Text> : null}
        {room.time ? (
          <Tag
            label={`${room.time} · ${room.confirmed ? 'Potvrđeno' : 'Predloženo'}`}
            tone={room.confirmed ? 'confirmed' : 'proposed'}
          />
        ) : null}
        {room.revision ? (
          <View style={[styles.revision, { backgroundColor: p.paper }]}>
            <Text style={[styles.mentor, { color: p.ink }]}>Izmenjeno rešenje</Text>
            <Text style={[styles.body, { color: p.ink }]}>{room.revision}</Text>
            <Text style={[styles.meta, { color: p.soft }]}>Obrazloženje · {room.reason}</Text>
          </View>
        ) : null}
        {!room.confirmed && student ? (
          <View style={styles.block}>
            <Text style={[styles.label, { color: p.ink }]}>Slobodni termini</Text>
            {free.length > 0 ? (
              <View style={styles.wrap}>
                {free.map((slot) => (
                  <Choice key={slot} label={slot} selected={selected === slot} onPress={() => setTime(slot)} />
                ))}
              </View>
            ) : (
              <Text style={[styles.meta, { color: p.soft }]}>Nema slobodnih termina.</Text>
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
            <Text style={[styles.meta, { color: p.soft }]}>Čeka se predlog termina.</Text>
          )
        ) : null}
      </Panel>
      {room.confirmed ? (
        <Panel>
          <Text style={[styles.heading, { color: p.ink }]}>Razgovor</Text>
          {room.messages.length === 0 ? <Text style={[styles.meta, { color: p.soft }]}>Još nema poruka.</Text> : null}
          {room.messages.map((message, index) => {
            const mine = message.author === data.me.name;
            return (
              <Enter key={`${message.date}-${index}`} index={index}>
              <View style={[styles.bubble, { backgroundColor: mine ? p.mine : p.theirs }, mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.author, { color: p.ink }]}>{message.author}</Text>
                <Text style={[styles.body, { color: p.ink }]}>{message.text}</Text>
                <Text style={[styles.time, { color: p.soft }]}>{formatDate(message.date)}</Text>
              </View>
              </Enter>
            );
            })}
        </Panel>
      ) : null}
      {room.confirmed && student && !room.revision ? (
        <Panel>
          <Text style={[styles.heading, { color: p.ink }]}>Izmena rešenja</Text>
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
                <Text style={[styles.heading, { color: p.ink }]}>{byId(data.students, studentId)?.name || 'Učenik'}</Text>
                {existing.length > 0 ? (
                  existing.map((item) => (
                    <View key={item.id} style={[styles.revision, { backgroundColor: p.paper }]}>
                      <Text style={[styles.meta, { color: p.soft }]}>{formatDate(item.date)}</Text>
                      <Text style={[styles.body, { color: p.ink }]}>{item.text}</Text>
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
        <View style={[styles.composer, { backgroundColor: p.card, borderTopColor: p.line }]}>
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
      <BrandBar onHeight={setHeader} />
    </View>
    </FocusFade>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 24, gap: 14 },
  composer: {
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pageTitle: font.largeTitle,
  heading: font.title2,
  body: font.body,
  meta: font.subhead,
  mentor: { fontWeight: '700', fontSize: 17, lineHeight: 22 },
  block: { gap: 8 },
  label: { fontWeight: '600', fontSize: 15, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  revision: { borderRadius: 14, padding: 12, gap: 4 },
  bubble: { borderRadius: 16, padding: 12, gap: 4, maxWidth: '100%' },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  author: { fontWeight: '700', fontSize: 15, lineHeight: 20 },
  time: { fontSize: 12, lineHeight: 16 },
});
