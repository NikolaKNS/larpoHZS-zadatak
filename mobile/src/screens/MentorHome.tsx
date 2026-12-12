import { Text, View, StyleSheet } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { hapticSuccess } from '../haptics';
import { names } from '../labels';
import { useKorak } from '../state';
import { type as font, usePalette } from '../theme';
import { Button, Frame, Panel, Tag, Title } from '../ui';

export function MentorHome() {
  const { data, run } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;

  return (
    <Frame>
      <Title>Mentorstvo</Title>
      <Text style={[styles.lead, { color: p.soft }]}>Dodeljeni timovi i zahtevi. Potvrdi termin, pa nastavi razgovor.</Text>
      {data.rooms.length === 0 ? (
        <Panel>
          <Text style={[styles.empty, { color: p.ink }]}>Još nema prijava za mentorstvo.</Text>
        </Panel>
      ) : (
        data.rooms.map((room, index) => (
          <Panel key={room.id} index={index}>
            <Text style={[styles.heading, { color: p.ink }]}>{room.title}</Text>
            <Text style={[styles.meta, { color: p.soft }]}>
              {names(data.students, room.students)} · {room.time || 'Čeka se predlog termina'}
            </Text>
            {room.time ? (
              <Tag label={room.confirmed ? 'Potvrđeno' : 'Predloženo'} tone={room.confirmed ? 'confirmed' : 'proposed'} />
            ) : null}
            <View style={styles.actions}>
              {room.time && !room.confirmed ? (
                <Button
                  label="Potvrdi termin"
                  onPress={() =>
                    void run({ action: 'approve', id: room.id }).then((ok) => {
                      if (ok) void hapticSuccess();
                    })
                  }
                />
              ) : null}
              <Button
                kind={room.time && !room.confirmed ? 'secondary' : 'primary'}
                label="Termin i razgovor"
                onPress={() => navigation.navigate('Room', { roomId: room.id })}
              />
            </View>
          </Panel>
        ))
      )}
    </Frame>
  );
}

const styles = StyleSheet.create({
  lead: { ...font.body, marginTop: -6 },
  empty: font.body,
  heading: font.title2,
  meta: font.subhead,
  actions: { gap: 8 },
});
