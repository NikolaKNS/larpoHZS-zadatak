import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BANNER_PRESETS, shownBanner } from './banners';
import { pickBanner } from './photo';
import { useKorak } from './state';
import { colors } from './theme';
import { Avatar, PhotoControls } from './ui';

function PresetArt({ id, height, suffix }: { id: string; height: number; suffix: string }) {
  const preset = BANNER_PRESETS.find((item) => item.id === id) || BANNER_PRESETS[0];
  const gradient = 'banner-' + suffix;
  return (
    <Svg width="100%" height={height} viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={preset.colors[0]} />
          <Stop offset="1" stopColor={preset.colors[1]} />
        </LinearGradient>
      </Defs>
      <Rect width="960" height="240" fill={'url(#' + gradient + ')'} />
      <Circle cx="160" cy="190" r="90" fill="rgba(255,255,255,0.16)" />
      <Circle cx="820" cy="40" r="70" fill="rgba(255,255,255,0.12)" />
    </Svg>
  );
}

export function ProfileBanner({
  name,
  photo,
  banner,
  headline,
  allowPhoto = false,
}: {
  name: string;
  photo?: string;
  banner?: string;
  headline?: string;
  allowPhoto?: boolean;
}) {
  const { run } = useKorak();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const chosen = shownBanner(banner);
  const custom = chosen.startsWith('data:');
  const preset = custom ? '' : chosen.slice('preset:'.length);

  async function upload() {
    setPending(true);
    setError('');
    try {
      const next = await pickBanner();
      if (next) await run({ action: 'profileBanner', banner: next });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Naslovna slika nije sačuvana.');
    }
    setPending(false);
  }

  return (
    <View style={styles.card}>
      <View style={styles.art}>
        {custom ? (
          <Image source={{ uri: chosen }} style={styles.photo} />
        ) : (
          <PresetArt id={preset} height={132} suffix="cover" />
        )}
        <View style={styles.tools}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Promeni naslovnu sliku"
            disabled={pending}
            onPress={() => void upload()}
            style={styles.tool}
          >
            <Ionicons name="create-outline" size={16} color={colors.ink} />
            <Text style={styles.toolText}>{pending ? 'Čuvam…' : 'Naslovna'}</Text>
          </Pressable>
          {custom ? (
            <Pressable
              accessibilityRole="button"
              disabled={pending}
              onPress={() => void run({ action: 'profileBanner', banner: '' })}
              style={styles.tool}
            >
              <Text style={styles.toolText}>Podrazumevana</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={styles.body}>
        <View style={styles.avatarWrap}>
          <Avatar name={name} photo={photo} size={84} />
        </View>
        <Text style={styles.name}>{name}</Text>
        {headline ? <Text style={styles.headline}>{headline}</Text> : null}
        {allowPhoto ? <PhotoControls photo={photo} /> : null}
        <View style={styles.presets} accessibilityRole="radiogroup">
          {BANNER_PRESETS.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityLabel={'Uzorak ' + item.label}
              accessibilityState={{ selected: preset === item.id }}
              onPress={() => void run({ action: 'profileBanner', banner: 'preset:' + item.id })}
              style={[styles.swatch, preset === item.id && styles.swatchOn]}
            >
              <PresetArt id={item.id} height={28} suffix={item.id} />
            </Pressable>
          ))}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  art: { height: 132, backgroundColor: '#6238ea' },
  photo: { width: '100%', height: '100%' },
  tools: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 8 },
  tool: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolText: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  body: { paddingHorizontal: 16, paddingBottom: 16, marginTop: -36, gap: 8 },
  avatarWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  headline: { color: colors.soft, fontWeight: '600', fontSize: 16 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: {
    width: 52,
    height: 32,
    borderRadius: 9,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchOn: { borderColor: colors.ink },
  error: { color: colors.alert, fontWeight: '600' },
});
