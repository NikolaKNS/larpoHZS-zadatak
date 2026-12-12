import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { assetUrl } from '../api';
import { categories, kinds, places, statuses, unavailable, formatDate } from '../labels';
import { useKorak } from '../state';
import { byId, type Offer, type OfferKind } from '../types';
import { BrandBar } from '../ui';
import { cardShadow, colors } from '../theme';

const kindColor: Record<OfferKind, string> = {
  workshop: colors.purple,
  internship: colors.internship,
  event: colors.event,
};

export function DiscoverScreen() {
  const { data, baseUrl, reload, run } = useKorak();
  const [kind, setKind] = useState<'' | OfferKind>('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [pageHeight, setPageHeight] = useState(0);
  const [page, setPage] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2300);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setPage(0);
  }, [kind, savedOnly]);

  if (!data) return null;
  const saved = data.saved;
  const matches = data.offers.filter((offer) => {
    if (savedOnly && !saved.includes(offer.id)) return false;
    if (!savedOnly && unavailable(offer)) return false;
    if (kind && offer.kind !== kind) return false;
    return true;
  });

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  const onViewableItemsChanged = useRef<NonNullable<FlatList<Offer>['props']['onViewableItemsChanged']>>(
    ({ viewableItems }) => {
      const next = viewableItems[0]?.index;
      if (typeof next === 'number') setPage(next);
    },
  ).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 70 }).current;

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
            <Text style={[styles.saveToggleText, savedOnly && styles.saveToggleTextOn]}>
              Sačuvano
            </Text>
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
      <View style={styles.deck} onLayout={(event) => setPageHeight(event.nativeEvent.layout.height)}>
        {pageHeight > 0 && matches.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>
              {savedOnly ? 'Još nema sačuvanih prilika' : kind ? 'Nema rezultata za ovu vrstu' : 'Trenutno nema otvorenih prijava'}
            </Text>
            <Text style={styles.emptyBody}>
              {savedOnly
                ? 'Izaberi oznaku za čuvanje na prilici koja te zanima.'
                : 'Objavljene radionice, prakse i događaji pojaviće se ovde.'}
            </Text>
          </View>
        ) : null}
        {pageHeight > 0 && matches.length > 0 ? (
          <FlatList
            key={`${kind}:${savedOnly}`}
            data={matches}
            keyExtractor={(offer) => String(offer.id)}
            pagingEnabled
            snapToInterval={pageHeight}
            snapToAlignment="start"
            disableIntervalMomentum
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: pageHeight, offset: pageHeight * index, index })}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.purple} />
            }
            renderItem={({ item, index }) => (
              <View style={{ height: pageHeight }}>
                <OfferCard
                  offer={item}
                  hint={index === 0 && matches.length > 1}
                  onOpen={() => {
                    const current = data.applications.find(
                      (application) => application.offerId === item.id && application.status !== 'withdrawn',
                    );
                    if (current) navigation.navigate('Prijave');
                    else navigation.navigate('Apply', { offerId: item.id });
                  }}
                  onSaved={(wasMarked) =>
                    setToast(wasMarked ? 'Uklonjeno iz sačuvanih.' : 'Prilika je sačuvana.')
                  }
                  run={run}
                  saved={saved.includes(item.id)}
                  image={assetUrl(baseUrl, item.art)}
                  company={byId(data.companies, item.companyId)?.name || 'Kompanija'}
                  status={
                    data.applications.find(
                      (application) => application.offerId === item.id && application.status !== 'withdrawn',
                    )?.status
                  }
                />
              </View>
            )}
          />
        ) : null}
        {matches.length > 1 ? (
          <View pointerEvents="none" style={styles.dots}>
            {matches.map((offer, index) => (
              <View key={offer.id} style={[styles.dot, index === page && styles.dotOn]} />
            ))}
          </View>
        ) : null}
      </View>
      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

function OfferCard({
  offer,
  company,
  image,
  saved,
  status,
  hint,
  onOpen,
  onSaved,
  run,
}: {
  offer: Offer;
  company: string;
  image: string;
  saved: boolean;
  status?: string;
  hint: boolean;
  onOpen: () => void;
  onSaved: (wasMarked: boolean) => void;
  run: ReturnType<typeof useKorak>['run'];
}) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const closed = unavailable(offer);
  const action = status
    ? statuses[status as keyof typeof statuses] || status
    : closed || (offer.selective ? 'Odgovori i prijavi se' : 'Rezerviši mesto');

  async function toggle() {
    if (saving) return;
    setSaving(true);
    const ok = await run({ action: 'save', id: offer.id });
    setSaving(false);
    if (ok) onSaved(saved);
  }

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <View style={styles.poster}>
          {failed ? (
            <View style={[styles.fallback, { backgroundColor: kindColor[offer.kind] }]}>
              <Text style={styles.fallbackText}>{kinds[offer.kind]}</Text>
            </View>
          ) : (
            <Image
              source={{ uri: image }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              onError={() => setFailed(true)}
              accessibilityIgnoresInvertColors
            />
          )}
          <View style={styles.category}>
            <View style={[styles.categoryDot, { backgroundColor: kindColor[offer.kind] }]} />
            <Text style={styles.categoryText}>{kinds[offer.kind]}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Ukloni iz sačuvanih' : 'Sačuvaj'}
            accessibilityState={{ selected: saved, disabled: saving }}
            disabled={saving}
            onPress={() => void toggle()}
            style={styles.bookmark}
          >
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? colors.purple : colors.ink} />
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.hostRow}>
            <Text style={styles.host} numberOfLines={1}>
              {company} · {offer.topic}
            </Text>
            {!closed ? (
              <View style={styles.seats}>
                <Text style={styles.seatsText}>
                  {offer.selective ? 'Do ' : 'Još '}
                  {places(offer.left)}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {offer.title}
          </Text>
          <Text style={styles.description} numberOfLines={3}>
            {offer.description}
          </Text>
          <Fact icon="location-outline" text={offer.location} />
          <Fact icon="calendar-outline" text={offer.schedule} />
          <Fact icon="star-outline" text={offer.benefit} />
          <Text style={styles.deadline} numberOfLines={1}>
            Prijave do {formatDate(offer.deadline)}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={!!closed && !status}
            onPress={onOpen}
            style={({ pressed }) => [
              styles.cta,
              !!closed && !status && styles.ctaMuted,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.ctaText, !!closed && !status && styles.ctaMutedText]}>{action}</Text>
          </Pressable>
          {hint ? <Text style={styles.hint}>Prevuci nagore za sledeću priliku</Text> : null}
        </View>
      </View>
    </View>
  );
}

function Fact({ icon, text }: { icon: 'location-outline' | 'calendar-outline' | 'star-outline'; text: string }) {
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={16} color={colors.purple} />
      <Text style={styles.factText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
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
  deck: { flex: 1 },
  page: { flex: 1, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16 },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...cardShadow,
  },
  poster: { flex: 1.05, backgroundColor: colors.pale, minHeight: 140 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fallbackText: { color: colors.white, fontWeight: '800', fontSize: 22 },
  category: {
    position: 'absolute',
    left: 12,
    top: 12,
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  categoryText: { fontWeight: '700', fontSize: 13, color: colors.ink },
  bookmark: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1.15, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 4 },
  hostRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  host: { flex: 1, fontWeight: '700', color: colors.ink },
  seats: {
    backgroundColor: colors.greenBg,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  seatsText: { color: colors.greenInk, fontSize: 12, fontWeight: '700' },
  cardTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  description: { color: colors.soft, lineHeight: 20 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  factText: { color: colors.ink, flex: 1 },
  deadline: { color: colors.soft, fontSize: 13 },
  cta: {
    marginTop: 6,
    minHeight: 46,
    borderRadius: 13,
    backgroundColor: colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  ctaMuted: { backgroundColor: colors.pale },
  ctaText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  ctaMutedText: { color: colors.ink },
  hint: { textAlign: 'center', color: colors.soft, fontSize: 12, marginTop: 2 },
  pressed: { opacity: 0.86 },
  emptyWrap: { flex: 1, padding: 24, justifyContent: 'center', gap: 8 },
  emptyTitle: { fontSize: 24, fontWeight: '800', color: colors.ink },
  emptyBody: { color: colors.soft, fontSize: 16, lineHeight: 22 },
  dots: { position: 'absolute', right: 8, top: '38%', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#d7d5e0' },
  dotOn: { backgroundColor: colors.purple, height: 16 },
  toast: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    backgroundColor: colors.ink,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  toastText: { color: colors.white, fontWeight: '600' },
});
