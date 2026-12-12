import { Text } from 'react-native';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { byId } from '../types';
import { Frame, Panel, Title } from '../ui';

export function IdeasScreen() {
  const { data } = useKorak();
  const p = usePalette();
  if (!data) return null;
  const mine = data.projects.filter((project) => !project.studentId || project.studentId === data.me.id);
  return (
    <Frame>
      <Title>Ideje</Title>
      <Text style={{ color: p.soft }}>Tvoje ideje i otvorena takmičenja.</Text>
      {mine.length === 0 ? (
        <Panel>
          <Text style={{ color: p.ink }}>Još nema sačuvanih ideja.</Text>
        </Panel>
      ) : (
        mine.map((project) => (
          <Panel key={project.id}>
            <Text style={{ color: p.ink, fontWeight: '700', fontSize: 17 }}>{project.title}</Text>
            <Text style={{ color: p.soft }}>{project.body}</Text>
          </Panel>
        ))
      )}
      <Text style={{ color: p.ink, fontSize: 22, fontWeight: '700' }}>Takmičenja</Text>
      {data.competitions.map((item) => (
        <Panel key={item.id}>
          <Text style={{ color: p.ink, fontWeight: '700', fontSize: 17 }}>{item.title}</Text>
          <Text style={{ color: p.soft }}>
            {byId(data.companies, item.companyId)?.name || 'Kompanija'}
            {item.topic ? ` · ${item.topic}` : ''}
          </Text>
        </Panel>
      ))}
    </Frame>
  );
}
