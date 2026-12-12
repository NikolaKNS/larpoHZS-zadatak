import { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { unavailable } from '../labels';
import { useKorak } from '../state';
import { tracks, usePalette } from '../theme';
import { byId } from '../types';
import { Button, Choice, Frame, Panel, Title } from '../ui';

export function SearchScreen() {
  const { data } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [track, setTrack] = useState('');
  const matches = useMemo(() => {
    if (!data) return [];
    return data.offers.filter((offer) => !unavailable(offer) && (!track || offer.track === track));
  }, [data, track]);
  if (!data) return null;
  return (
    <Frame>
      <Title>Pretraga</Title>
      <Text style={{ color: p.soft }}>Filtriraj špil po oblasti. Sačuvane prilike ostaju u špilu.</Text>
      <Choice label="Sve" selected={!track} onPress={() => setTrack('')} />
      {tracks.map((name) => (
        <Choice key={name} label={name} selected={track === name} onPress={() => setTrack(name)} />
      ))}
      <Text style={{ color: p.soft }}>{matches.length} prilika</Text>
      {matches.slice(0, 30).map((offer) => (
        <Panel key={offer.id}>
          <Text style={{ color: p.ink, fontWeight: '700', fontSize: 17 }}>{offer.title}</Text>
          <Text style={{ color: p.soft }}>{byId(data.companies, offer.companyId)?.name}</Text>
          <Button label="Otvori" kind="secondary" onPress={() => navigation.navigate('Apply', { offerId: offer.id })} />
        </Panel>
      ))}
    </Frame>
  );
}
