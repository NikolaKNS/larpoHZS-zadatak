import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { hapticSelection, hapticSuccess, hapticWarning } from '../haptics';
import { answersLabel, dayLabel } from '../labels';
import { Enter, PressableScale } from '../motion';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { byId, type DailyReportRow, type DailyView } from '../types';
import { Button, Eyebrow, Frame, Panel, Tag, Title } from '../ui';

const letters = ['A', 'B', 'C', 'D'];

export function QuestionScreen() {
  const { data } = useKorak();
  const p = usePalette();
  if (!data) return null;
  if (data.me.role === 'mentors') return <MentorDaily rows={data.dailyReport ?? []} />;
  if (data.daily) return <StudentDaily daily={data.daily} />;
  return (
    <Frame>
      <Title>Pitanje dana</Title>
      <Panel>
        <Text style={[styles.body, { color: p.ink }]}>
          Pitanje dana je za učenike. Mentori vide rezultate svojih timova.
        </Text>
      </Panel>
    </Frame>
  );
}

function StudentDaily({ daily }: { daily: DailyView }) {
  const { data, run } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [choice, setChoice] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const question = daily.question;
  const mine = daily.mine;
  const rooms = (data?.rooms ?? []).filter((room) => room.confirmed);
  const seen = useRef(!!mine);

  useEffect(() => {
    if (!mine || seen.current) return;
    seen.current = true;
    void (mine.correct ? hapticSuccess() : hapticWarning());
  }, [mine]);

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
    if (ok) {
      void hapticSuccess();
      setSent(roomId);
    }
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
        <Stat value={daily.streak} label="Uzastopni dani" />
        <Stat value={daily.correct} label="Tačni odgovori" />
      </View>
      {question.code ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.codeScroll, { backgroundColor: p.codeBg }]}>
          <Text style={[styles.code, { color: p.codeFg }]}>{question.code}</Text>
        </ScrollView>
      ) : null}
      <View style={styles.options}>
        {question.options.map((text, index) => {
          const picked = (mine ? mine.choice : choice) === index;
          const right = !!mine && index === question.answer;
          const wrong = !!mine && picked && !mine.correct;
          return (
            <Enter key={letters[index]} index={index}>
              <PressableScale
                accessibilityRole="button"
                accessibilityState={{ selected: picked, disabled: !!mine || pending }}
                disabled={!!mine || pending}
                onPress={() => {
                  void hapticSelection();
                  setChoice(index);
                }}
                style={[
                  styles.option,
                  { backgroundColor: p.card, borderColor: p.line },
                  !mine && picked && { borderColor: p.paleBorder, backgroundColor: p.pale },
                  right && { backgroundColor: p.rightBg, borderColor: p.rightBorder },
                  wrong && { backgroundColor: p.wrongBg, borderColor: p.wrongBorder },
                ]}
              >
                <Text style={[styles.letter, { color: p.ink }, right && { color: p.rightFg }, wrong && { color: p.wrongFg }]}>
                  {letters[index]}
                </Text>
                <Text style={[styles.optionText, { color: p.ink }, right && { color: p.rightFg }, wrong && { color: p.wrongFg }]}>
                  {text}
                </Text>
              </PressableScale>
            </Enter>
          );
        })}
      </View>
      {!mine ? (
        <Button label={pending ? 'Šaljem…' : 'Pošalji odgovor'} disabled={choice == null || pending} onPress={() => void submit()} />
      ) : (
        <Panel reveal>
          <Text style={[styles.result, { color: p.ink }]}>{mine.correct ? 'Tačno!' : 'Nije tačno.'}</Text>
          {!mine.correct && question.answer != null ? (
            <Text style={[styles.body, { color: p.ink }]}>Tačan odgovor je {letters[question.answer]}.</Text>
          ) : null}
          {question.explain ? <Text style={[styles.body, { color: p.ink }]}>{question.explain}</Text> : null}
          <Text style={[styles.subhead, { color: p.ink }]}>Kako su odgovarali učenici</Text>
          <Text style={[styles.muted, { color: p.soft }]}>
            {answersLabel((daily.distribution ?? []).reduce((sum, row) => sum + row.count, 0))}
          </Text>
          {(daily.distribution ?? []).map((row, index) => (
            <Enter key={letters[index]} index={index} reveal>
              <View style={styles.share}>
                <Text style={[styles.letter, { color: p.ink }]}>{letters[index]}</Text>
                <View style={[styles.track, { backgroundColor: p.track }]}>
                  <View style={[styles.fill, { width: `${row.share}%`, backgroundColor: p.purple }]} />
                </View>
                <Text style={[styles.shareText, { color: p.ink }]}>
                  {row.share}% · {row.count}
                </Text>
              </View>
            </Enter>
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
          <Text style={[styles.body, { color: p.ink }]}>Pitanje je u razgovoru.</Text>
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
  const p = usePalette();
  return (
    <Frame>
      <Eyebrow>Poslednjih sedam dana</Eyebrow>
      <Title>Pitanje dana</Title>
      <Text style={[styles.muted, { color: p.soft }]}>Rezultati učenika iz tvojih dodeljenih timova.</Text>
      {rows.length === 0 ? (
        <Panel>
          <Text style={[styles.body, { color: p.ink }]}>Još nema dodeljenih učenika.</Text>
        </Panel>
      ) : (
        rows.map((row, index) => (
          <Panel key={row.studentId} index={index}>
            <Text style={[styles.subhead, { color: p.ink }]}>{byId(data?.students, row.studentId)?.name || 'Učenik'}</Text>
            {row.recent.length === 0 ? (
              <Text style={[styles.body, { color: p.ink }]}>Nema odgovora u poslednjih sedam dana.</Text>
            ) : null}
            {row.recent.map((entry) => (
              <Text key={entry.date} style={[styles.body, { color: p.ink }]}>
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
  const p = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: p.card, borderColor: p.line }]}>
      <Text style={[styles.statNum, { color: p.ink }]}>{value}</Text>
      <Text style={[styles.muted, { color: p.soft }]}>{label}</Text>
    </View>
  );
}

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  body: font.body,
  muted: { ...font.subhead },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 2,
  },
  statNum: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  codeScroll: { borderRadius: 14 },
  code: {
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
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 52,
  },
  letter: { width: 22, fontWeight: '800', fontSize: 17, lineHeight: 22 },
  optionText: { flex: 1, ...font.body },
  result: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  subhead: { fontSize: 20, lineHeight: 25, fontWeight: '700' },
  share: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 8, borderRadius: 99, overflow: 'hidden' },
  fill: { height: 8 },
  shareText: { width: 72, textAlign: 'right', fontSize: 13, lineHeight: 18 },
});
