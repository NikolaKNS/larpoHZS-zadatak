import { Text } from 'react-native';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { byId } from '../types';
import { BackLink, Frame, Panel, Title } from '../ui';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';

export function CompetitionsScreen() {
  const { data } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  if (!data) return null;
  return (
    <Frame>
      <BackLink label="Otkrij" onPress={() => navigation.goBack()} />
      <Title>Takmičenja</Title>
      <Text style={{ color: p.soft }}>Izmišljena školska takmičenja. Jedna pobednička ideja po krugu.</Text>
      {data.competitions.length === 0 ? (
        <Panel>
          <Text style={{ color: p.ink }}>Još nema takmičenja.</Text>
        </Panel>
      ) : (
        data.competitions.map((item, index) => (
          <Panel key={item.id} index={index}>
            <Text style={{ color: p.ink, fontSize: 22, fontWeight: '700' }}>{item.title}</Text>
            <Text style={{ color: p.soft }}>
              {byId(data.companies, item.companyId)?.name || 'Kompanija'}
              {item.topic ? ` · ${item.topic}` : ''}
            </Text>
          </Panel>
        ))
      )}
    </Frame>
  );
}
