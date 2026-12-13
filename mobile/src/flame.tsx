import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from './theme';
import { FLAME_INNER, FLAME_OUTER, FLAME_SOLID, streakHint, streakLevel } from './streak';

export function FlameIcon({ level = 0, size = 28 }: { level?: number; size?: number }) {
  const step = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0;
  if (step === 3) {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d={FLAME_OUTER} fill="#F86800" />
        <Path d={FLAME_INNER} fill="#F8D000" />
      </Svg>
    );
  }
  if (step === 2) {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d={FLAME_SOLID} fill="#111111" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path
        d={FLAME_SOLID}
        fill="none"
        stroke={step === 0 ? '#b7b4c2' : '#1b1929'}
        strokeWidth={3.2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function Streak({ streak }: { streak: number }) {
  const level = streakLevel(streak);
  return (
    <View
      style={styles.block}
      accessibilityLabel={
        (level ? `Nivo ${level}. ` : '') + `${streak}. ${streakHint(streak)}`
      }
    >
      <View style={styles.row}>
        <FlameIcon level={level} />
        <Text style={styles.num}>{streak}</Text>
      </View>
      {level > 0 ? <Text style={styles.level}>Nivo {level}</Text> : null}
      <Text style={styles.hint}>Uzastopni dani</Text>
      <Text style={styles.hint}>{streakHint(streak)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  num: { fontSize: 28, fontWeight: '800', color: colors.ink },
  level: { fontSize: 13, fontWeight: '700', color: colors.ink },
  hint: { fontSize: 12, fontWeight: '600', color: colors.soft },
});
