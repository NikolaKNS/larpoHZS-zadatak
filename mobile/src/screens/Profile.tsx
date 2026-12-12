import { Text } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { Button, Frame, Panel, Title } from '../ui';

export function ProfileScreen() {
  const { data, setPicking } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  const room = data.rooms[0];
  return (
    <Frame>
      <Title>{data.me.name}</Title>
      <Text style={{ color: p.soft }}>Prijave, termini i portfolio.</Text>
      <Panel>
        <Button label="Moje prijave" onPress={() => navigation.navigate('Prijave')} />
        <Button
          kind="secondary"
          label="Termini"
          onPress={() => (room ? navigation.navigate('Room', { roomId: room.id }) : navigation.navigate('Prijave'))}
        />
        <Button kind="secondary" label="Portfolio" onPress={() => navigation.navigate('Portfolio')} />
        <Button kind="secondary" label="Promeni demo ulogu" onPress={() => setPicking(true)} />
      </Panel>
    </Frame>
  );
}
