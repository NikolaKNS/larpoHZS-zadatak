import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { answersLabel, dayLabel } from '../labels';
import { useKorak } from '../state';
import { byId, type DailyReportRow, type DailyView } from '../types';
import { Streak } from '../flame';
import { Avatar, Button, Eyebrow, Frame, Panel, Tag, Title } from '../ui';
import { colors } from '../theme';

const letters = ['A', 'B', 'C', 'D'];

export function QuestionScreen() {
  const { data } = useKorak();
  if (!data) return null;
  if (data.me.role === 'mentors') return <MentorDaily rows={data.dailyReport ?? []} />;
  if (data.daily) return <StudentDaily daily={data.daily} />;
  return (
    <Frame>
      <Title>Pitanje dana</Title>
      <Panel>
        <Text style={styles.body}>Pitanje dana je za učenike. Mentori vide rezultate svojih timova.</Text>
      </Panel>
    </Frame>
  );
}

function StudentDaily({ daily }: { daily: DailyView }) {
  const { data, run } = useKorak();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [choice, setChoice] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const question = daily.question;
  const mine = daily.mine;
  const rooms = (data?.rooms ?? []).filter((room) => room.confirmed);

  async function submit() {
    if (choice == null || pending || mine) return;
    setPending(true);
    await run({ action: 'daily', choice });
    setPending(false);
  }

  async function ask(roomId: number) {
    if (pending) return;
    setPending(true);
    const ok = await run({ action: 'askMentor', id: roomId });
    setPending(false);
    if (ok) setSent(roomId);
  }

  return (
    <Frame>
      <Eyebrow>{`Pitanje dana · ${dayLabel(daily.date)}`}</Eyebrow>
      <Title>{question.prompt}</Title>
      <View style={styles.metaRow}>
        <Tag label={question.difficulty} />
        <Tag label={question.topic} />
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Streak streak={daily.streak} />
        </View>
        <Stat value={daily.correct} label="Tačni odgovori" />
      </View>
      {question.code ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.codeScroll}>
          <Text style={styles.code}>{question.code}</Text>
        </ScrollView>
      ) : null}
      <View style={styles.options}>
        {question.options.map((text, index) => {
          const picked = (mine ? mine.choice : choice) === index;
          const right = !!mine && index === question.answer;
          const wrong = !!mine && picked && !mine.correct;
          return (
            <Pressable
              key={letters[index]}
              accessibilityRole="button"
              accessibilityState={{ selected: picked, disabled: !!mine || pending }}
              disabled={!!mine || pending}
              onPress={() => setChoice(index)}
              style={[
                styles.option,
                !mine && picked && styles.optionOn,
                right && styles.optionRight,
                wrong && styles.optionWrong,
              ]}
            >
              <Text style={[styles.letter, right && styles.letterRight, wrong && styles.letterWrong]}>
                {letters[index]}
              </Text>
              <Text style={[styles.optionText, right && styles.letterRight, wrong && styles.letterWrong]}>{text}</Text>
            </Pressable>
          );
        })}
      </View>
      {!mine ? (
        <Button label={pending ? 'Šaljem…' : 'Pošalji odgovor'} disabled={choice == null || pending} onPress={() => void submit()} />
      ) : (
        <Panel>
          <Text style={styles.result}>{mine.correct ? 'Tačno!' : 'Nije tačno.'}</Text>
          {!mine.correct && question.answer != null ? (
            <Text style={styles.body}>Tačan odgovor je {letters[question.answer]}.</Text>
          ) : null}
          {question.explain ? <Text style={styles.body}>{question.explain}</Text> : null}
          <Text style={styles.subhead}>Kako su odgovarali učenici</Text>
          <Text style={styles.muted}>
            {answersLabel((daily.distribution ?? []).reduce((sum, row) => sum + row.count, 0))}
          </Text>
          {(daily.distribution ?? []).map((row, index) => (
            <View key={letters[index]} style={styles.share}>
              <Text style={styles.letter}>{letters[index]}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${row.share}%` }]} />
              </View>
              <Text style={styles.shareText}>
                {row.share}% · {row.count}
              </Text>
            </View>
          ))}
        </Panel>
      )}
      {rooms.map((room) => (
        <Button
          key={room.id}
          kind="secondary"
          label={`Pitaj mentora · ${byId(data?.mentors, room.mentorId)?.name || 'Mentor'}`}
          disabled={pending}
          onPress={() => void ask(room.id)}
        />
      ))}
      {sent != null ? (
        <Panel>
          <Text style={styles.body}>Pitanje je u razgovoru.</Text>
          <Button
            label="Otvori razgovor"
            onPress={() => navigation.navigate('Prijave', { screen: 'Room', params: { roomId: sent } })}
          />
        </Panel>
      ) : null}
    </Frame>
  );
}

function MentorDaily({ rows }: { rows: DailyReportRow[] }) {
  const { data } = useKorak();
  return (
    <Frame>
      <Eyebrow>Poslednjih sedam dana</Eyebrow>
      <Title>Pitanje dana</Title>
      <Text style={styles.muted}>Rezultati učenika iz tvojih dodeljenih timova.</Text>
      {rows.length === 0 ? (
        <Panel>
          <Text style={styles.body}>Još nema dodeljenih učenika.</Text>
        </Panel>
      ) : (
        rows.map((row) => (
          <Panel key={row.studentId}>
            <View style={styles.person}>
              <Avatar
                name={byId(data?.students, row.studentId)?.name || 'Učenik'}
                photo={byId(data?.students, row.studentId)?.photo}
                size={32}
              />
              <Text style={styles.subhead}>{byId(data?.students, row.studentId)?.name || 'Učenik'}</Text>
            </View>
            {row.recent.length === 0 ? <Text style={styles.body}>Nema odgovora u poslednjih sedam dana.</Text> : null}
            {row.recent.map((entry) => (
              <Text key={entry.date} style={styles.body}>
                {dayLabel(entry.date)} · {entry.correct ? 'Tačno' : 'Netačno'} · {entry.prompt}
              </Text>
            ))}
          </Panel>
        ))
      )}
    </Frame>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statNum}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  body: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  muted: { color: colors.soft, fontSize: 14, lineHeight: 20 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stats: { flexDirection: 'row', gap: 12 },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stat: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 2,
  },
  statNum: { fontSize: 28, fontWeight: '800', color: colors.ink },
  codeScroll: { backgroundColor: '#171928', borderRadius: 14 },
  code: {
    color: '#f4f1ff',
    fontFamily: mono,
    fontSize: 14,
    lineHeight: 21,
    padding: 14,
  },
  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 12,
    minHeight: 52,
  },
  optionOn: { borderColor: '#c5b9ff', backgroundColor: colors.pale },
  optionRight: { backgroundColor: '#e2f7ef', borderColor: '#9ad7c0' },
  optionWrong: { backgroundColor: '#fde8ee', borderColor: '#f3b3c2' },
  letter: { width: 22, fontWeight: '800', color: colors.ink, fontSize: 16 },
  letterRight: { color: '#12644d' },
  letterWrong: { color: '#8d2040' },
  optionText: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 22 },
  result: { fontSize: 24, fontWeight: '800', color: colors.ink },
  subhead: { fontSize: 18, fontWeight: '800', color: colors.ink },
  share: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 8, borderRadius: 99, backgroundColor: colors.pale, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.purple },
  shareText: { width: 72, textAlign: 'right', color: colors.ink, fontSize: 13 },
});
