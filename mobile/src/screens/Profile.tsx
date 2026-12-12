import { Text } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { Button, Frame, Panel, Title } from '../ui';

export function ProfileScreen() {
  const { data, logout } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  const room = data.rooms[0];
  return (
    <Frame>
      <Title>{data.me.name}</Title>
      <Text style={{ color: p.soft }}>Prijave, termini i portfolio.</Text>
      <Panel>
        <Button label="Moje prijave" onPress={() => navigation.navigate('Tabs', { screen: 'Prijave' })} />
        <Button
          kind="secondary"
          label="Termini"
          onPress={() => (room ? navigation.navigate('Room', { roomId: room.id }) : navigation.navigate('Tabs', { screen: 'Prijave' }))}
        />
        <Button kind="secondary" label="Portfolio" onPress={() => navigation.navigate('Tabs', { screen: 'Portfolio' })} />
        <Button kind="secondary" label="Pitanje dana" onPress={() => navigation.navigate('Pitanje')} />
        <Button kind="secondary" label="2:1 izazov" onPress={() => navigation.navigate('Izazov')} />
        <Button kind="secondary" label="Odjava" onPress={() => void logout()} />
      </Panel>
    </Frame>
  );
}
