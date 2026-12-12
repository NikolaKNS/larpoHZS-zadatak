import { Text } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { byId } from '../types';
import { Button, Frame, Panel, Title } from '../ui';

export function SavedScreen() {
  const { data } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  const offers = data.offers.filter((offer) => data.saved.includes(offer.id));
  return (
    <Frame>
      <Title>Sačuvano</Title>
      {offers.length === 0 ? (
        <Panel>
          <Text style={{ color: p.ink }}>Još nema sačuvanih prilika.</Text>
          <Button label="Otkrij prilike" onPress={() => navigation.navigate('Otkrij')} />
        </Panel>
      ) : (
        offers.map((offer) => (
          <Panel key={offer.id}>
            <Text style={{ color: p.ink, fontWeight: '700', fontSize: 17 }}>{offer.title}</Text>
            <Text style={{ color: p.soft }}>{byId(data.companies, offer.companyId)?.name}</Text>
            <Button label="Otvori" kind="secondary" onPress={() => navigation.navigate('Apply', { offerId: offer.id })} />
          </Panel>
        ))
      )}
    </Frame>
  );
}
