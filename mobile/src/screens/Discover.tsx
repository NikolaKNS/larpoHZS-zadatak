import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  PanResponder,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { assetUrl } from '../api';
import { categories, formatDate, kinds, places, unavailable } from '../labels';
import { useKorak } from '../state';
import { byId, type Offer, type OfferKind } from '../types';
import { BrandBar, Button, Eyebrow, Monogram, Muted } from '../ui';
import { colors } from '../theme';

const kindColor: Record<OfferKind, string> = {
  workshop: colors.purple,
  internship: colors.internship,
  event: colors.event,
};

function useSwipeResponder(pan: Animated.Value, finish: (dir: number) => void) {
  return useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_, gesture) => {
          pan.setValue(gesture.dx);
        },
        onPanResponderRelease: (_, gesture) => {
          const speed = Number.isFinite(gesture.vx) ? gesture.vx * 1000 : 0;
          if (gesture.dx > 100 || speed > 500) finish(1);
          else if (gesture.dx < -100 || speed < -500) finish(-1);
          else {
            Animated.spring(pan, {
              toValue: 0,
              stiffness: 300,
              damping: 25,
              mass: 1,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(pan, { toValue: 0, stiffness: 300, damping: 25, mass: 1, useNativeDriver: true }).start();
        },
      }),
    [pan, finish],
  );
}

export function DiscoverScreen() {
  const { data, baseUrl, run } = useKorak();
  const [kind, setKind] = useState<'' | OfferKind>('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [toast, setToast] = useState('');
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [pan] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const [rise] = useState(() => new Animated.Value(0));

  const matches = useMemo(() => {
    if (!data) return [];
    return data.offers.filter((offer) => {
      if (savedOnly && !data.saved.includes(offer.id)) return false;
      if (!savedOnly && unavailable(offer)) return false;
      if (kind && offer.kind !== kind) return false;
      return true;
    });
  }, [data, kind, savedOnly]);
  const [flippedId, setFlippedId] = useState<number | null>(null);
  const signature = matches.map((offer) => offer.id).join(',');
  const [deck, setDeck] = useState(() => ({
    signature,
    order: matches.map((offer) => offer.id),
    skipped: [] as number[],
  }));
  if (deck.signature !== signature) {
    setFlippedId(null);
    setDeck({ signature, order: matches.map((offer) => offer.id), skipped: [] });
  }
  const order = deck.signature === signature ? deck.order : matches.map((offer) => offer.id);
  const skipped = deck.signature === signature ? deck.skipped : [];

  useEffect(() => {
    pan.setValue(0);
  }, [signature, pan]);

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
  const topId = top?.id;
  const flipped = flippedId === topId;

  useEffect(() => {
    if (!topId) return;
    scale.setValue(0.95);
    rise.setValue(12);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, stiffness: 300, damping: 25, mass: 1, useNativeDriver: true }),
      Animated.spring(rise, { toValue: 0, stiffness: 300, damping: 25, mass: 1, useNativeDriver: true }),
    ]).start();
  }, [topId, signature, rise, scale]);

  const commitRef = useRef<(dir: number) => void>(() => {});
  function commit(dir: number) {
    if (!topId || !data) return;
    const id = topId;
    setFlippedId(null);
    pan.setValue(0);
    if (dir < 0) {
      setDeck((current) => ({
        ...current,
        order: current.order.filter((item) => item !== id),
        skipped: [...current.skipped, id],
      }));
      void pulse(false);
      return;
    }
    setDeck((current) => ({ ...current, order: current.order.filter((item) => item !== id) }));
    void pulse(true);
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
  useLayoutEffect(() => {
    commitRef.current = commit;
  });

  const finish = useCallback((dir: number) => {
    Animated.timing(pan, { toValue: dir * 520, duration: 280, useNativeDriver: true }).start(({ finished }) => {
      if (finished) commitRef.current(dir);
    });
  }, [pan]);

  function undo() {
    setFlippedId(null);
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
    setDeck({ signature, order: matches.map((offer) => offer.id), skipped: [] });
    pan.setValue(0);
  }

  const responder = useSwipeResponder(pan, finish);

  const rotate = pan.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-18deg', '0deg', '18deg'],
  });
  const saveOpacity = pan.interpolate({ inputRange: [0, 100], outputRange: [0, 1], extrapolate: 'clamp' });
  const skipOpacity = pan.interpolate({ inputRange: [-100, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const cardOpacity = pan.interpolate({
    inputRange: [-520, -140, 0, 140, 520],
    outputRange: [0, 1, 1, 1, 0],
    extrapolate: 'clamp',
  });

  if (!data) return null;
  const applied = top
    ? data.applications.find((item) => item.offerId === top.id && item.status !== 'withdrawn')
    : undefined;

  return (
    <View style={styles.screen}>
      <BrandBar />
      <View style={styles.head}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{savedOnly ? 'Sačuvano' : 'Otkrij prilike'}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: savedOnly }}
            accessibilityLabel="Sačuvano"
            onPress={() => setSavedOnly((value) => !value)}
            style={[styles.saveToggle, savedOnly && styles.saveToggleOn]}
          >
            <Ionicons
              name={savedOnly ? 'bookmark' : 'bookmark-outline'}
              size={16}
              color={savedOnly ? colors.purple : colors.ink}
            />
            <Text style={[styles.saveToggleText, savedOnly && styles.saveToggleTextOn]}>Sačuvano</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
          {categories.map((item) => {
            const selected = kind === item.kind;
            return (
              <Pressable
                key={item.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setKind(item.kind)}
                style={styles.catHit}
              >
                <Text style={[styles.cat, selected && styles.catOn]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.stage}>
        {!matches.length ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>
              {savedOnly
                ? 'Još nema sačuvanih prilika'
                : kind
                  ? 'Nema rezultata za ovu vrstu'
                  : 'Trenutno nema otvorenih prijava'}
            </Text>
          </View>
        ) : !top ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>Pogledao si sve ponude</Text>
            <Pressable accessibilityRole="button" onPress={reset} style={styles.reset}>
              <Text style={styles.resetText}>Prikaži ponovo</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {behind ? (
              <View pointerEvents="none" aria-hidden style={[styles.card, styles.backCard]}>
                <CardFace
                  offer={behind}
                  company={byId(data.companies, behind.companyId)?.name || 'Kompanija'}
                  website={byId(data.companies, behind.companyId)?.website}
                  image={assetUrl(baseUrl, behind.art)}
                />
              </View>
            ) : null}
            <Animated.View
              key={top.id}
              style={[
                styles.card,
                {
                  opacity: cardOpacity,
                  transform: [{ translateX: pan }, { translateY: rise }, { rotate }, { scale }],
                },
              ]}
              {...responder.panHandlers}
            >
              <FlippableCard
                offer={top}
                company={byId(data.companies, top.companyId)?.name || 'Kompanija'}
                website={byId(data.companies, top.companyId)?.website}
                image={assetUrl(baseUrl, top.art)}
                flipped={flipped}
                applied={!!applied}
                onApply={() => {
                  if (applied) navigation.navigate('Prijave');
                  else navigation.navigate('Apply', { offerId: top.id });
                }}
              />
              <Animated.View style={[styles.stamp, styles.stampSkip, { opacity: skipOpacity }]}>
                <Text style={styles.stampSkipText}>PRESKOČI</Text>
              </Animated.View>
              <Animated.View style={[styles.stamp, styles.stampSave, { opacity: saveOpacity }]}>
                <Text style={styles.stampSaveText}>SAČUVAJ</Text>
              </Animated.View>
            </Animated.View>
          </>
        )}
      </View>
      {top ? (
        <View style={styles.actions}>
          <Round label="Preskoči" onPress={() => finish(-1)} color="#c42348">
            <Ionicons name="close" size={28} color="#c42348" />
          </Round>
          <Round label="Vrati poslednju preskočenu" onPress={undo} disabled={!skipped.length} small>
            <Ionicons name="arrow-undo" size={22} color={colors.ink} />
          </Round>
          <Round label="Sačuvaj" onPress={() => finish(1)} fill="#14784a">
            <Ionicons name="heart" size={26} color={colors.white} />
          </Round>
          <Round
            label={flipped ? 'Vrati karticu' : 'Detalji prilike'}
            fill={colors.purple}
            onPress={() => setFlippedId(flipped ? null : top.id)}
          >
            <Ionicons name="information" size={26} color={colors.white} />
          </Round>
        </View>
      ) : null}
      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Round({
  children,
  label,
  onPress,
  disabled,
  fill,
  color,
  small,
}: {
  children: ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fill?: string;
  color?: string;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.round,
        small && styles.roundSmall,
        { backgroundColor: fill || colors.white, borderColor: color || colors.line },
        disabled && styles.roundOff,
      ]}
    >
      {children}
    </Pressable>
  );
}

type CardProps = { offer: Offer; company: string; website?: string; image: string };

function FlippableCard({
  offer, company, website, image, flipped, applied, onApply,
}: CardProps & { flipped: boolean; applied: boolean; onApply: () => void }) {
  const [turn] = useState(() => new Animated.Value(0));
  const reduceMotion = useRef(false);
  useEffect(() => {
    const update = (value: boolean) => { reduceMotion.current = value; };
    void AccessibilityInfo.isReduceMotionEnabled().then(update);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => listener.remove();
  }, []);
  useEffect(() => {
    const animation = Animated.timing(turn, {
      toValue: flipped ? 1 : 0,
      duration: reduceMotion.current ? 0 : 340,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [flipped, turn]);

  function face(back: boolean) {
    const rotateY = turn.interpolate({
      inputRange: [0, 1],
      outputRange: back ? ['-180deg', '0deg'] : ['0deg', '180deg'],
    });
    return {
      ...StyleSheet.absoluteFill,
      transform: [{ perspective: 1000 }, { rotateY }],
      backfaceVisibility: 'hidden' as const,
    };
  }

  const closed = unavailable(offer);
  return (
    <>
      <Animated.View style={face(false)} aria-hidden={flipped} pointerEvents="none">
        <CardFace offer={offer} company={company} image={image} />
      </Animated.View>
      <Animated.View style={face(true)} aria-hidden={!flipped} pointerEvents={flipped ? 'auto' : 'none'}>
        <ScrollView style={styles.reverse} contentContainerStyle={styles.details}>
          <View style={styles.companyRow}>
            <Monogram name={company} />
            <Eyebrow>{company + ' · ' + offer.topic}</Eyebrow>
          </View>
          {website ? (
            <Text style={styles.site} onPress={() => Linking.openURL(website).catch(() => {})}>
              Sajt kompanije
            </Text>
          ) : null}
          <Text style={styles.detailTitle}>{offer.title}</Text>
          <Text style={styles.detailText}>{offer.description}</Text>
          <Text style={styles.detailStrong}>{offer.location} · {offer.schedule}</Text>
          <Text style={styles.detailText}>{offer.benefit}</Text>
          {offer.eligibility ? <Muted>{offer.eligibility}</Muted> : null}
          <Muted>{places(offer.left)} · {offer.pairs && offer.left >= 2 ? 'Samostalno ili u paru' : 'Samostalno'}</Muted>
          <Muted>Prijave do {formatDate(offer.deadline)}</Muted>
          {offer.question ? <Text style={styles.detailStrong}>{offer.question}</Text> : null}
          {!applied && closed ? <Muted>{closed}</Muted> : (
            <Button label={applied ? 'Otvori prijavu' : 'Prijavi se'} onPress={onApply} disabled={!flipped} />
          )}
        </ScrollView>
      </Animated.View>
    </>
  );
}

function CardFace({ offer, company, image }: CardProps) {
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
        <View style={styles.companyRow}>
          <Monogram name={company} />
          <Text style={styles.company} numberOfLines={1}>
            {company}
          </Text>
        </View>
        <Text style={styles.description} numberOfLines={3}>
          {offer.description}
        </Text>
      </View>
    </View>
  );
}

async function pulse(save: boolean) {
  try {
    await Haptics.impactAsync(save ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Desktop and some web builds have no haptic engine.
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  head: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.paper },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.7, color: colors.ink, flex: 1 },
  saveToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  saveToggleOn: { backgroundColor: colors.pale, borderColor: '#c5b9ff' },
  saveToggleText: { fontWeight: '700', color: colors.ink },
  saveToggleTextOn: { color: colors.purple },
  cats: { gap: 18, paddingTop: 8 },
  catHit: { minHeight: 40, justifyContent: 'center' },
  cat: { color: colors.soft, fontWeight: '700', fontSize: 15, paddingBottom: 8 },
  catOn: { color: colors.purple, borderBottomWidth: 3, borderBottomColor: colors.purple },
  stage: { flex: 1, margin: 16, marginBottom: 8 },
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.ink,
  },
  backCard: { transform: [{ scale: 0.95 }, { translateY: 12 }] },
  face: { flex: 1, borderRadius: 28, overflow: 'hidden' },
  reverse: { flex: 1, backgroundColor: colors.white, borderRadius: 28, overflow: 'hidden' },
  details: { padding: 22, gap: 12 },
  detailTitle: { fontSize: 24, color: colors.ink, fontWeight: '800' },
  detailText: { fontSize: 16, color: colors.ink, lineHeight: 22 },
  detailStrong: { fontSize: 16, color: colors.ink, fontWeight: '700' },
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
    color: colors.ink,
    fontWeight: '700',
    fontSize: 13,
    borderRadius: 99,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cardTitle: { color: colors.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  company: { color: colors.white, fontWeight: '700', flexShrink: 1 },
  site: { color: colors.purple, fontWeight: '700', textDecorationLine: 'underline' },
  description: { color: '#efeaff', lineHeight: 20 },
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
    paddingBottom: 16,
  },
  round: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundSmall: { width: 46, height: 46, borderRadius: 23 },
  roundOff: { opacity: 0.4 },
  emptyWrap: { flex: 1, justifyContent: 'center', gap: 12, padding: 12 },
  emptyTitle: { fontSize: 24, fontWeight: '800', color: colors.ink },
  reset: {
    alignSelf: 'flex-start',
    backgroundColor: colors.purple,
    borderRadius: 13,
    minHeight: 46,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  resetText: { color: colors.white, fontWeight: '700' },
  toast: {
    position: 'absolute',
    bottom: 92,
    alignSelf: 'center',
    backgroundColor: colors.ink,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  toastText: { color: colors.white, fontWeight: '600' },
});
