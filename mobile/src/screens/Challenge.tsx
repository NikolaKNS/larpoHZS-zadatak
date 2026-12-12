import { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { hapticSuccess, hapticWarning } from '../haptics';
import { useKorak } from '../state';
import { usePalette } from '../theme';
import { BackLink, Button, Choice, Field, Frame, Panel, Title } from '../ui';

export function ChallengeScreen() {
  const { run } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [vote, setVote] = useState('');
  const [guess, setGuess] = useState('');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [why, setWhy] = useState('');
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy || !first.trim() || !second.trim() || !why.trim() || !ask.trim()) return;
    setBusy(true);
    const ok = await run({
      action: 'idea',
      title: `${first.trim()} / ${second.trim()}`,
      body: why.trim(),
      question: ask.trim(),
    });
    setBusy(false);
    if (ok) {
      void hapticSuccess();
      navigation.navigate('Portfolio');
    }
  }

  return (
    <Frame>
      <BackLink label="Otkrij" onPress={() => navigation.goBack()} />
      <Title>2:1 izazov</Title>
      <Panel>
        <Text style={{ color: p.ink, fontSize: 22, fontWeight: '700' }}>Rival 2 : 1 Tvoj tim</Text>
        <Text style={{ color: p.soft }}>Poraz u poslednjem minutu. Šta prvo nudiš igraču?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {['Odmah revanš', 'Savet pre revanša'].map((label) => (
            <Choice key={label} label={label} selected={vote === label} onPress={() => setVote(label)} />
          ))}
        </View>
        {vote ? (
          <>
            <Text style={{ color: p.ink }}>
              U izmišljenom primeru 60 od 100 igra opet posle revanša, a 55 posle saveta. Šta bolje prolazi kod
              početnika?
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['Revanš', 'Savet'].map((label) => (
                <Choice
                  key={label}
                  label={label}
                  selected={guess === label}
                  onPress={() => {
                    setGuess(label);
                    void (label === 'Savet' ? hapticSuccess() : hapticWarning());
                  }}
                />
              ))}
            </View>
          </>
        ) : null}
        {guess ? (
          <>
            <Text style={{ color: guess === 'Savet' ? p.greenInk : p.alert, fontWeight: '700' }}>
              {guess === 'Savet' ? 'Tačno!' : 'Pogledaj rezultate.'} Početnici češće igraju posle saveta (20/40 prema
              10/40).
            </Text>
            <Field label="Prvo dugme" value={first} onChangeText={setFirst} maxLength={32} />
            <Field label="Drugo dugme" value={second} onChangeText={setSecond} maxLength={32} />
            <Field label="Za koga praviš ekran i zašto?" value={why} onChangeText={setWhy} multiline />
            <Field label="Pitanje za mentora" value={ask} onChangeText={setAsk} multiline maxLength={240} />
            <Button label={busy ? 'Čuvam…' : 'Sačuvaj u portfolio'} disabled={busy} onPress={() => void save()} />
          </>
        ) : null}
      </Panel>
    </Frame>
  );
}