import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Frame } from '../ui';
import { colors } from '../theme';

export function QuestionScreen() {
  return (
    <Frame>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Ionicons name="help-circle-outline" size={28} color={colors.purple} />
        </View>
        <Text style={styles.kicker}>Rezervisano</Text>
        <Text style={styles.title}>Pitanje dana</Text>
        <Text style={styles.body}>
          Ovde će stajati dnevno pitanje sa ponuđenim odgovorima, za tim i mentora. Kolega upravo
          dodaje to pitanje na isti API. Tab je spreman, sadržaj još nije.
        </Text>
      </View>
    </Frame>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 22,
    gap: 10,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { color: '#6043c6', fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', fontSize: 12 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  body: { color: colors.soft, fontSize: 16, lineHeight: 23 },
});
