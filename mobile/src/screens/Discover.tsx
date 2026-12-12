import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { assetUrl } from '../api';
import { GlassGroup, GlassSurface } from '../glass';
import { hapticImpact, hapticSelection } from '../haptics';
import { categories, kinds, unavailable } from '../labels';
import { EXIT_SPRING, FocusFade, POP_SPRING, PressableScale } from '../motion';
import { AppIcon } from '../symbol';
import { useKorak } from '../state';
import { colors, type as font, usePalette } from '../theme';
import { byId, type Offer, type OfferKind } from '../types';
import { BrandBar, useTabClearance } from '../ui';

const kindColor: Record<OfferKind, string> = {
  workshop: colors.purple,
  internship: colors.internship,
  event: colors.event,
};

type DeckHandle = { exit: (dir: 1 | -1) => void };

export function DiscoverScreen() {
  const { data, baseUrl, run } = useKorak();
  const p = usePalette();
  const clearance = useTabClearance();
  const [header, setHeader] = useState(110);
  const [kind, setKind] = useState<'' | OfferKind>('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [toast, setToast] = useState('');
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const deckRef = useRef<DeckHandle>(null);

  const matches = useMemo(() => {
    if (!data) return [];
    return data.offers.filter((offer) => {
      if (savedOnly && !data.saved.includes(offer.id)) return false;
      if (!savedOnly && unavailable(offer)) return false;
      if (kind && offer.kind !== kind) return false;
      return true;
    });
  }, [data, kind, savedOnly]);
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
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2300);
    return () => clearTimeout(timer);
  }, [toast]);

  const cards = order
    .map((id) => matches.find((offer) => offer.id === id))
    .filter((offer): offer is Offer => !!offer);
  const top = cards[0];
  const behind = cards[1];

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
      else {
        setDeck((current) => ({ ...current, order: [id, ...current.order.filter((item) => item !== id)] }));
      }
    });
  }

  function undo() {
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
  }

  function reset() {
    void hapticSelection();
    setDeck({ signature, order: matches.map((offer) => offer.id), skipped: [] });
  }

  if (!data) return null;
  const applied = top
    ? data.applications.find((item) => item.offerId === top.id && item.status !== 'withdrawn')
    : undefined;

  return (
    <FocusFade>
      <View style={[styles.screen, { backgroundColor: p.paper }]}>
        <View style={{ flex: 1, paddingTop: header, paddingBottom: clearance }}>
          <View style={styles.head}>
            <View style={styles.titleRow}>
              <Text
                accessibilityRole="header"
                style={[styles.title, { color: p.ink }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {savedOnly ? 'Sačuvano' : 'Otkrij prilike'}
              </Text>
              <PressableScale
                accessibilityRole="button"
                accessibilityState={{ selected: savedOnly }}
                accessibilityLabel="Sačuvano"
                onPress={() => {
                  void hapticSelection();
                  setSavedOnly((value) => !value);
                }}
              >
                <GlassSurface
                  effect="clear"
                  tint={savedOnly ? p.pale : undefined}
                  fallbackColor={savedOnly ? p.pale : undefined}
                  style={[styles.saveToggle, savedOnly && { borderColor: p.paleBorder }]}
                >
                  <AppIcon
                    ios={savedOnly ? 'bookmark.fill' : 'bookmark'}
                    fallback={savedOnly ? 'bookmark' : 'bookmark-outline'}
                    size={16}
                    color={savedOnly ? p.purpleText : p.inkHex}
                  />
                  <Text style={[styles.saveToggleText, { color: savedOnly ? p.purpleText : p.ink }]}>Sačuvano</Text>
                </GlassSurface>
              </PressableScale>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
              {categories.map((item) => {
                const selected = kind === item.kind;
                return (
                  <PressableScale
                    key={item.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      void hapticSelection();
                      setKind(item.kind);
                    }}
                  >
                    <GlassSurface
                      effect="clear"
                      tint={selected ? p.pale : undefined}
                      fallbackColor={selected ? p.pale : undefined}
                      style={[styles.catChip, selected && { borderColor: p.paleBorder }]}
                    >
                      <Text style={[styles.cat, { color: selected ? p.purpleText : p.soft }]}>{item.label}</Text>
                    </GlassSurface>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
          <View style={styles.stage}>
            {!matches.length ? (
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptyTitle, { color: p.ink }]}>
                  {savedOnly
                    ? 'Još nema sačuvanih prilika'
                    : kind
                      ? 'Nema rezultata za ovu vrstu'
                      : 'Trenutno nema otvorenih prijava'}
                </Text>
              </View>
            ) : !top ? (
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptyTitle, { color: p.ink }]}>Pogledao si sve ponude</Text>
                <PressableScale accessibilityRole="button" onPress={reset} style={[styles.reset, { backgroundColor: p.purple }]}>
                  <Text style={[styles.resetText, { color: p.white }]}>Prikaži ponovo</Text>
                </PressableScale>
              </View>
            ) : (
              <>
                {behind ? (
                  <View pointerEvents="none" style={[styles.card, styles.backCard]}>
                    <CardFace
                      offer={behind}
                      company={byId(data.companies, behind.companyId)?.name || 'Kompanija'}
                      image={assetUrl(baseUrl, behind.art)}
                    />
                  </View>
                ) : null}
                <SwipeCard
                  key={top.id}
                  ref={deckRef}
                  offer={top}
                  company={byId(data.companies, top.companyId)?.name || 'Kompanija'}
                  image={assetUrl(baseUrl, top.art)}
                  onCommit={commit}
                />
              </>
            )}
          </View>
          {top ? (
            <GlassGroup spacing={8} style={styles.actions}>
              <Round label="Preskoči" onPress={() => deckRef.current?.exit(-1)} tint="#c42348">
                <AppIcon ios="xmark" fallback="close" size={26} color="#c42348" />
              </Round>
              <Round label="Vrati poslednju preskočenu" onPress={undo} disabled={!skipped.length} small>
                <AppIcon ios="arrow.uturn.backward" fallback="arrow-undo" size={22} color={p.inkHex} />
              </Round>
              <Round label="Sačuvaj" onPress={() => deckRef.current?.exit(1)} fill="#14784a">
                <AppIcon ios="heart.fill" fallback="heart" size={24} color={colors.white} />
              </Round>
              <Round
                label={applied ? 'Otvori prijavu' : 'Prijavi se'}
                fill={colors.purple}
                onPress={() => {
                  if (applied) navigation.navigate('Prijave');
                  else navigation.navigate('Apply', { offerId: top.id });
                }}
              >
                <AppIcon ios="info.circle" fallback="information" size={26} color={colors.white} />
              </Round>
            </GlassGroup>
          ) : null}
        </View>
        <BrandBar onHeight={setHeader} />
        {toast ? (
          <View style={[styles.toast, { bottom: clearance + 12 }]} pointerEvents="none">
            <GlassSurface effect="regular" fallbackColor={p.inkHex} style={styles.toastGlass}>
              <Text style={[styles.toastText, { color: p.white }]}>{toast}</Text>
            </GlassSurface>
          </View>
        ) : null}
      </View>
    </FocusFade>
  );
}

const SwipeCard = forwardRef(function SwipeCard(
  {
    offer,
    company,
    image,
    onCommit,
  }: {
    offer: Offer;
    company: string;
    image: string;
    onCommit: (dir: number) => void;
  },
  ref: Ref<DeckHandle>,
) {
  const tx = useSharedValue(0);
  const scale = useSharedValue(0.95);
  const rise = useSharedValue(12);
  const locked = useSharedValue(false);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    scale.value = withSpring(1, POP_SPRING);
    rise.value = withSpring(0, POP_SPRING);
    return () => {
      mounted.current = false;
    };
  }, [rise, scale]);

  const commitDir = useMemo(
    () => (dir: number) => {
      if (!mounted.current) return;
      onCommitRef.current(dir);
    },
    [],
  );

  function springOff(dir: 1 | -1, velocity: number) {
    'worklet';
    if (locked.value) return;
    locked.value = true;
    runOnJS(hapticImpact)(dir > 0 ? 'medium' : 'light');
    tx.value = withSpring(dir * 560, { ...EXIT_SPRING, velocity }, (finished) => {
      if (finished) runOnJS(commitDir)(dir);
    });
  }

  useImperativeHandle(ref, () => ({
    exit(dir: 1 | -1) {
      runOnUI(springOff)(dir, dir * 980);
    },
  }));

  const pan = Gesture.Pan()
    .maxPointers(1)
    .activeOffsetX([-8, 8])
    .failOffsetY([-18, 18])
    .onUpdate((event) => {
      if (locked.value) return;
      tx.value = event.translationX;
    })
    .onEnd((event, success) => {
      if (locked.value) return;
      if (!success) {
        tx.value = withSpring(0, POP_SPRING);
        return;
      }
      const dx = event.translationX;
      const velocity = event.velocityX;
      if (dx > 100 || velocity > 500) springOff(1, velocity);
      else if (dx < -100 || velocity < -500) springOff(-1, velocity);
      else tx.value = withSpring(0, POP_SPRING);
    });

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(tx.value, [-200, 0, 200], [-18, 0, 18], Extrapolation.CLAMP);
    const opacity = interpolate(tx.value, [-560, -140, 0, 140, 560], [0, 1, 1, 1, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [
        { translateX: tx.value },
        { translateY: rise.value },
        { rotate: `${rotate}deg` },
        { scale: scale.value },
      ],
    };
  });
  const saveStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [0, 100], [0, 1], Extrapolation.CLAMP),
  }));
  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [-100, 0], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        <CardFace offer={offer} company={company} image={image} />
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampSkip, skipStyle]}>
          <Text style={styles.stampSkipText}>PRESKOČI</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampSave, saveStyle]}>
          <Text style={styles.stampSaveText}>SAČUVAJ</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
});

function Round({
  children,
  label,
  onPress,
  disabled,
  fill,
  tint,
  small,
}: {
  children: ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fill?: string;
  tint?: string;
  small?: boolean;
}) {
  const p = usePalette();
  const radius = small ? 24 : 29;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.round,
        small && styles.roundSmall,
        { borderRadius: radius },
        disabled && styles.roundOff,
      ]}
    >
      <GlassSurface
        interactive
        effect="regular"
        tint={fill || tint}
        fallbackColor={fill || p.frost}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {children}
    </PressableScale>
  );
}

function CardFace({ offer, company, image }: { offer: Offer; company: string; image: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={styles.face}>
      {failed ? (
        <View style={[styles.fallback, { backgroundColor: kindColor[offer.kind] }]} />
      ) : (
        <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
      )}
      <View style={styles.shade} />
      <View style={styles.copy}>
        <Text style={styles.kind}>{kinds[offer.kind]}</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  head: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { ...font.largeTitle, flex: 1 },
  saveToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  saveToggleText: { fontWeight: '700', fontSize: 15 },
  cats: { gap: 8, paddingVertical: 2 },
  catChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cat: { fontWeight: '700', fontSize: 15, lineHeight: 20 },
  stage: { flex: 1, margin: 16, marginBottom: 8 },
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.purpleDeep,
  },
  backCard: { transform: [{ scale: 0.95 }, { translateY: 12 }] },
  face: { flex: 1 },
  fallback: { flex: 1 },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
    backgroundColor: 'rgba(23, 25, 40, 0.55)',
  },
  copy: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, gap: 4 },
  kind: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.92)',
    color: '#1b1929',
    fontWeight: '700',
    fontSize: 13,
    borderRadius: 99,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cardTitle: { color: colors.white, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.36 },
  company: { color: colors.white, fontWeight: '700', fontSize: 17, lineHeight: 22 },
  description: { color: '#efeaff', lineHeight: 20, fontSize: 15 },
  stamp: {
    position: 'absolute',
    top: 28,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.84)',
  },
  stampSkip: { left: 16, transform: [{ rotate: '-12deg' }] },
  stampSave: { right: 16, transform: [{ rotate: '12deg' }] },
  stampSkipText: { color: '#c42348', fontWeight: '800', letterSpacing: 1, fontSize: 18 },
  stampSaveText: { color: '#14784a', fontWeight: '800', letterSpacing: 1, fontSize: 18 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 8,
  },
  round: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundSmall: { width: 48, height: 48 },
  roundOff: { opacity: 0.4 },
  emptyWrap: { flex: 1, justifyContent: 'center', gap: 12, padding: 12 },
  emptyTitle: { ...font.title2 },
  reset: {
    alignSelf: 'flex-start',
    borderRadius: 13,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  resetText: { fontWeight: '600', fontSize: 17 },
  toast: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  toastGlass: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  toastText: { fontWeight: '600', fontSize: 15 },
});
