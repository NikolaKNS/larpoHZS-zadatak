import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GlassSurface } from '../glass';
import { AppIcon } from '../symbol';
import { hapticImpact, hapticSelection } from '../haptics';
import { kinds, unavailable } from '../labels';
import { EXIT_SPRING, POP_SPRING, PressableScale } from '../motion';
import { useKorak } from '../state';
import { tokens, tracks, usePalette } from '../theme';
import { byId, type Offer } from '../types';

export function DiscoverScreen() {
  const { data, baseUrl, run } = useKorak();
  const p = usePalette();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [track, setTrack] = useState('');
  const [searching, setSearching] = useState(false);
  const [toast, setToast] = useState('');
  const exitRef = useRef<(dir: 1 | -1) => void>(() => {});

  const matches = useMemo(() => {
    if (!data) return [];
    return data.offers.filter((offer) => {
      // Saved offers stay swipeable. Only this visit's swipes leave the stack.
      if (unavailable(offer)) return false;
      if (track && offer.track !== track) return false;
      return true;
    });
  }, [data, track]);
  const signature = matches.map((offer) => offer.id).join(',');
  const [deck, setDeck] = useState(() => ({
    signature,
    order: matches.map((offer) => offer.id),
    skipped: [] as number[],
  }));
  if (deck.signature !== signature) {
    setDeck({ signature, order: matches.map((offer) => offer.id), skipped: [] });
  }
  const order = deck.signature === signature ? deck.order : matches.map((offer) => offer.id);
  const skipped = deck.signature === signature ? deck.skipped : [];

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2300);
    return () => clearTimeout(timer);
  }, [toast]);

  const cards = order
    .map((id) => matches.find((offer) => offer.id === id))
    .filter((offer): offer is Offer => !!offer)
    .slice(0, 3);
  const top = cards[0];

  function commit(dir: number) {
    if (!top || !data) return;
    const id = top.id;
    if (dir < 0) {
      setDeck((current) => ({
        ...current,
        order: current.order.filter((item) => item !== id),
        skipped: [...current.skipped, id],
      }));
      return;
    }
    setDeck((current) => ({ ...current, order: current.order.filter((item) => item !== id) }));
    if (data.saved.includes(id)) {
      setToast('Prilika je sačuvana.');
      return;
    }
    void run({ action: 'save', id }).then((ok) => {
      if (ok) setToast('Prilika je sačuvana.');
      else setDeck((current) => ({ ...current, order: [id, ...current.order.filter((item) => item !== id)] }));
    });
  }

  if (!data) return null;
  const applied = top
    ? data.applications.find((item) => item.offerId === top.id && item.status !== 'withdrawn')
    : undefined;

  return (
    <View style={[styles.screen, { backgroundColor: p.paper }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Profil, ${data.me.name}`}
        onPress={() => navigation.navigate('Profil')}
        style={styles.avatarHit}
      >
        <View style={[styles.avatar, { backgroundColor: p.elevated }]}>
          <Text style={{ color: p.purple, fontWeight: '800' }}>{data.me.name[0]}</Text>
        </View>
      </PressableScale>
      <View style={styles.stage}>
        {cards.length === 0 ? (
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: p.ink }]}>
              {track ? 'Nema prilika za ovu oblast' : 'Pogledao si sve ponude'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void hapticSelection();
                setDeck({ signature, order: matches.map((offer) => offer.id), skipped: [] });
                if (track) setTrack('');
              }}
              style={[styles.reset, { backgroundColor: p.purple }]}
            >
              <Text style={{ color: p.onAccent, fontWeight: '700' }}>{track ? 'Prikaži sve' : 'Prikaži ponovo'}</Text>
            </Pressable>
          </View>
        ) : (
          [...cards].reverse().map((offer, index) => {
            const depth = cards.length - 1 - index;
            return (
              <DeckCard
                key={offer.id}
                offer={offer}
                depth={depth}
                company={byId(data.companies, offer.companyId)?.name || 'Kompanija'}
                image={`${baseUrl.replace(/\/$/, '')}/static/${offer.art}.webp`}
                onCommit={commit}
                onOpen={() => {
                  if (applied && depth === 0) navigation.navigate('Prijave');
                  else navigation.navigate('Apply', { offerId: offer.id });
                }}
                bindExit={depth === 0 ? (fn) => { exitRef.current = fn; } : undefined}
              />
            );
          })
        )}
      </View>
      {top ? (
        <View style={styles.actions}>
          <Round label="Preskoči" onPress={() => exitRef.current(-1)}>
            <AppIcon ios="xmark" fallback="close" size={26} color={p.skip} />
          </Round>
          <Round
            label="Vrati poslednju preskočenu"
            disabled={!skipped.length}
            small
            onPress={() => {
              void hapticSelection();
              setDeck((current) => {
                if (!current.skipped.length) return current;
                const id = current.skipped[current.skipped.length - 1];
                return {
                  ...current,
                  skipped: current.skipped.slice(0, -1),
                  order: [id, ...current.order.filter((item) => item !== id)],
                };
              });
            }}
          >
            <AppIcon ios="arrow.uturn.backward" fallback="arrow-undo" size={20} color={p.inkHex} />
          </Round>
          <Round label="Sačuvaj" fill onPress={() => exitRef.current(1)}>
            <AppIcon ios="heart.fill" fallback="heart" size={22} color={p.onAccent} />
          </Round>
          <Round
            label={applied ? 'Otvori prijavu' : 'Prijavi se'}
            onPress={() => {
              if (applied) navigation.navigate('Prijave');
              else navigation.navigate('Apply', { offerId: top.id });
            }}
          >
            <AppIcon ios="info.circle" fallback="information" size={26} color={p.purple} />
          </Round>
        </View>
      ) : null}
      {searching ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tracks} contentContainerStyle={styles.trackContent}>
          <TrackChip label="Sve" selected={!track} onPress={() => setTrack('')} />
          {tracks.map((name) => (
            <TrackChip key={name} label={name} selected={track === name} onPress={() => setTrack(name)} />
          ))}
        </ScrollView>
      ) : null}
      <GlassSurface tint={tokens.deep} fallbackColor="rgba(0, 53, 84, 0.78)" style={styles.play}>
        <PlayLink label="Pitanje dana" onPress={() => navigation.navigate('Pitanje')} />
        <PlayLink label="2:1 izazov" onPress={() => navigation.navigate('Izazov')} />
        <PlayLink label="Takmičenja" onPress={() => navigation.navigate('Takmicenja')} />
        <PlayLink label="Pretraga" selected={searching} onPress={() => setSearching((value) => !value)} />
      </GlassSurface>
      {toast ? (
        <View style={styles.toast} pointerEvents="none">
          <Text style={{ color: p.white, fontWeight: '700' }}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

function DeckCard({
  offer,
  depth,
  company,
  image,
  onCommit,
  onOpen,
  bindExit,
}: {
  offer: Offer;
  depth: number;
  company: string;
  image: string;
  onCommit: (dir: number) => void;
  onOpen: () => void;
  bindExit?: (fn: (dir: 1 | -1) => void) => void;
}) {
  const p = usePalette();
  const tx = useSharedValue(0);
  const enter = useSharedValue(0.94);
  const breath = useSharedValue(1);
  const savePop = useSharedValue(0);
  const skipPop = useSharedValue(0);
  const locked = useSharedValue(false);
  const onCommitRef = useRef(onCommit);
  const onOpenRef = useRef(onOpen);
  onCommitRef.current = onCommit;
  onOpenRef.current = onOpen;
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    enter.value = withSpring(1, POP_SPRING);
    breath.value = withRepeat(withTiming(1.018, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      mounted.current = false;
    };
  }, [breath, enter]);

  const finish = (dir: number) => {
    if (!mounted.current) return;
    onCommitRef.current(dir);
  };

  function springOff(dir: 1 | -1, velocity: number) {
    'worklet';
    if (locked.value) return;
    locked.value = true;
    runOnJS(hapticImpact)(dir > 0 ? 'medium' : 'light');
    tx.value = withSpring(dir * 560, { ...EXIT_SPRING, velocity }, (done) => {
      if (done) runOnJS(finish)(dir);
    });
  }

  useEffect(() => {
    if (!bindExit) return;
    bindExit((dir) => {
      runOnUI(springOff)(dir, dir * 980);
    });
  });

  const pan = Gesture.Pan()
    .enabled(depth === 0)
    .maxPointers(1)
    .activeOffsetX([-10, 10])
    .onUpdate((event) => {
      if (locked.value) return;
      tx.value = event.translationX;
      savePop.value = withSpring(Math.min(Math.max(event.translationX / 100, 0), 1), { damping: 14, stiffness: 260 });
      skipPop.value = withSpring(Math.min(Math.max(-event.translationX / 100, 0), 1), { damping: 14, stiffness: 260 });
    })
    .onEnd((event, success) => {
      if (locked.value) return;
      if (!success) {
        tx.value = withSpring(0, POP_SPRING);
        savePop.value = withSpring(0);
        skipPop.value = withSpring(0);
        return;
      }
      const dx = event.translationX;
      const velocity = event.velocityX;
      if (dx > 100 || velocity > 500) springOff(1, velocity);
      else if (dx < -100 || velocity < -500) springOff(-1, velocity);
      else {
        tx.value = withSpring(0, POP_SPRING);
        savePop.value = withSpring(0);
        skipPop.value = withSpring(0);
      }
    });
  const tap = Gesture.Tap()
    .enabled(depth === 0)
    .maxDistance(14)
    .onEnd(() => {
      runOnJS(onOpenRef.current)();
    });
  const gesture = Gesture.Exclusive(pan, tap);

  const cardStyle = useAnimatedStyle(() => {
    const drag = Math.min(Math.abs(tx.value) / 180, 1);
    const base = depth === 0 ? 1 : depth === 1 ? 0.96 : 0.92;
    const lift = depth === 0 ? 0 : 0.04;
    const y = depth === 0 ? 0 : depth === 1 ? -14 : -26;
    const rotate = depth === 0 ? interpolate(tx.value, [-220, 0, 220], [-16, 0, 16], Extrapolation.CLAMP) : 0;
    const fade = depth === 0 ? 1 : depth === 1 ? 0.92 : 0.78;
    const idle = depth === 0 && Math.abs(tx.value) < 6 ? breath.value : 1;
    return {
      opacity: interpolate(tx.value, [-560, -120, 0, 120, 560], [0, fade, fade, fade, 0], Extrapolation.CLAMP),
      zIndex: 10 - depth,
      transform: [
        { translateX: depth === 0 ? tx.value : 0 },
        { translateY: y - drag * (depth === 0 ? 0 : 16) },
        { rotate: `${rotate}deg` },
        { scale: (base + drag * lift) * enter.value * idle },
      ],
    };
  });
  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value * -0.16 }, { scale: 1.12 }],
  }));
  const saveStyle = useAnimatedStyle(() => ({
    opacity: savePop.value,
    transform: [{ scale: 0.6 + savePop.value * 0.4 }, { rotate: '12deg' }],
  }));
  const skipStyle = useAnimatedStyle(() => ({
    opacity: skipPop.value,
    transform: [{ scale: 0.6 + skipPop.value * 0.4 }, { rotate: '-12deg' }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View pointerEvents={depth === 0 ? 'auto' : 'none'} style={[styles.card, cardStyle]}>
        <Animated.Image source={{ uri: image }} style={[StyleSheet.absoluteFill, imageStyle]} resizeMode="cover" />
        <LinearGradient colors={['transparent', '#000000']} style={styles.shade} />
        {depth === 0 ? (
          <>
            <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampSkip, skipStyle]}>
              <Text style={[styles.stampText, { color: p.skip }]}>PRESKOČI</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampSave, saveStyle]}>
              <Text style={[styles.stampText, { color: p.purple }]}>SAČUVAJ</Text>
            </Animated.View>
          </>
        ) : null}
        <View style={styles.copy} pointerEvents="none">
          {offer.isDemo ? (
            <Text style={[styles.demo, { backgroundColor: p.purple, color: p.onAccent }]}>Demo</Text>
          ) : null}
          <Text style={[styles.kind, { color: p.purple }]}>{offer.track || kinds[offer.kind]}</Text>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {offer.title}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {company}
          </Text>
          <Text style={styles.description} numberOfLines={3}>
            {offer.description}
          </Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

function Round({
  children,
  label,
  onPress,
  disabled,
  fill,
  small,
}: {
  children: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fill?: boolean;
  small?: boolean;
}) {
  const p = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.round,
        small && styles.roundSmall,
        { backgroundColor: fill ? p.purple : p.card, borderColor: p.line },
        disabled && { opacity: 0.4 },
      ]}
    >
      {children}
    </PressableScale>
  );
}

function PlayLink({ label, onPress, selected }: { label: string; onPress: () => void; selected?: boolean }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={styles.playHit}>
      <Text style={[styles.playText, { color: selected ? p.onAccent : p.white }, selected && { backgroundColor: p.purple }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function TrackChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={styles.trackHit}>
      <Text style={[styles.trackText, { color: selected ? p.onAccent : p.white, backgroundColor: selected ? p.purple : p.elevated }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  avatarHit: { position: 'absolute', top: 54, right: 16, zIndex: 20, minWidth: 44, minHeight: 44 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, marginTop: 108, marginHorizontal: 16, marginBottom: 168 },
  card: { ...StyleSheet.absoluteFill, borderRadius: 28, overflow: 'hidden', backgroundColor: tokens.black },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
  copy: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, gap: 4 },
  demo: { alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: '800' },
  kind: { alignSelf: 'flex-start', overflow: 'hidden', backgroundColor: '#000000cc', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, fontWeight: '700', fontSize: 13 },
  cardTitle: { color: '#fff', fontSize: 28, lineHeight: 34, fontWeight: '700' },
  company: { color: '#fff', fontWeight: '700', fontSize: 17 },
  description: { color: '#C5D7E2', fontSize: 15, lineHeight: 20 },
  stamp: { position: 'absolute', top: 36, borderWidth: 3, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#000000d6' },
  stampSkip: { left: 18 },
  stampSave: { right: 18 },
  stampText: { fontWeight: '800', letterSpacing: 1, fontSize: 18 },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 92, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  round: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  roundSmall: { width: 48, height: 48, borderRadius: 24 },
  play: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    borderRadius: 22,
    flexDirection: 'row',
    padding: 6,
    gap: 4,
  },
  playHit: { flex: 1, minHeight: 44, justifyContent: 'center' },
  playText: { textAlign: 'center', fontWeight: '700', fontSize: 12, lineHeight: 16, borderRadius: 16, overflow: 'hidden', paddingVertical: 10, paddingHorizontal: 4 },
  tracks: { position: 'absolute', left: 12, right: 12, bottom: 156, maxHeight: 52 },
  trackContent: { gap: 8, alignItems: 'center' },
  trackHit: { minHeight: 44, justifyContent: 'center' },
  trackText: { overflow: 'hidden', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 10, fontWeight: '700', fontSize: 13 },
  empty: { flex: 1, justifyContent: 'center', gap: 12 },
  emptyTitle: { fontSize: 28, fontWeight: '700' },
  reset: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 13, paddingHorizontal: 16, justifyContent: 'center' },
  toast: { position: 'absolute', top: 108, alignSelf: 'center', backgroundColor: tokens.deep, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10 },
});
