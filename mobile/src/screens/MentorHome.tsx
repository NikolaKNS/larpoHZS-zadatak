import { Text, View, StyleSheet } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useKorak } from '../state';
import { byId } from '../types';
import { Button, Faces, Frame, Panel, Tag, Title } from '../ui';
import { colors } from '../theme';

export function MentorHome() {
  const { data, run } = useKorak();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;

  return (
    <Frame>
      <Title>Mentorstvo</Title>
      <Text style={styles.lead}>Dodeljeni timovi i zahtevi. Potvrdi termin, pa nastavi razgovor.</Text>
      {data.rooms.length === 0 ? (
        <Panel>
          <Text style={styles.empty}>Još nema prijava za mentorstvo.</Text>
        </Panel>
      ) : (
        data.rooms.map((room) => (
          <Panel key={room.id}>
            <Text style={styles.heading}>{room.title}</Text>
            <Faces
              people={room.students
                .map((id) => byId(data.students, id))
                .filter((person): person is NonNullable<typeof person> => !!person)}
            />
            <Text style={styles.meta}>{room.time || 'Čeka se predlog termina'}</Text>
            {room.time ? (
              <Tag label={room.confirmed ? 'Potvrđeno' : 'Predloženo'} tone={room.confirmed ? 'confirmed' : 'proposed'} />
            ) : null}
            <View style={styles.actions}>
              {room.time && !room.confirmed ? (
                <Button label="Potvrdi termin" onPress={() => void run({ action: 'approve', id: room.id })} />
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
  lead: { color: colors.soft, fontSize: 16, lineHeight: 22, marginTop: -6 },
  empty: { color: colors.ink, fontSize: 16 },
  heading: { fontSize: 22, fontWeight: '800', color: colors.ink },
  meta: { color: colors.soft, lineHeight: 20 },
  actions: { gap: 8 },
});
