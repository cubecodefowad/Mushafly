import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronLeft,
  Highlighter,
  Languages,
  Play,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { AudioBar } from "@/components/AudioBar";
import { GlassSurface } from "@/components/GlassSurface";
import { OptionSheet, type SheetSection } from "@/components/OptionSheet";
import { ReaderSettingsModal } from "@/components/ReaderSettingsModal";
import { VerseCard } from "@/components/VerseCard";
import { ACTIVE_GROUPS, RECITERS, reciterInfo } from "@/data/reciters";
import { KNOWN_RULES, ruleInfo } from "@/data/tajweed-rules";
import { renderTajweed } from "@/data/tajweed";
import { TRANSLATIONS, groupedTranslations, translationInfo, translationLabel } from "@/data/translations";
import { SOURCE, getSurah, type RawVerse } from "@/data/quran";
import { useSurahAudio } from "@/hooks/useSurahAudio";
import { useTranslation } from "@/hooks/useTranslation";
import { haptics } from "@/lib/haptics";
import { useReadingState } from "@/state/reading";
import { useSettings } from "@/state/settings";
import { fonts, tajweedColor } from "@/theme/tokens";

type ViewToken = {
  item: unknown;
  key: string;
  index: number | undefined;
  isViewable: boolean;
};

const TRANSLATION_SECTIONS: SheetSection[] = groupedTranslations().map((group) => ({
  title: group.label,
  options: group.translations.map((translation) => ({
    value: translation.languageCode,
    label: translation.label === translation.shortName ? translation.name : translation.shortName ?? translation.name,
    detail: [translation.translator, translation.source].filter(Boolean).join(" · "),
  })),
}));

const RECITER_SECTIONS: SheetSection[] = ACTIVE_GROUPS.map((group) => ({
  title: group.label,
  options: RECITERS.filter((reciter) => reciter.kind === group.kind).map((reciter) => ({
    value: reciter.id,
    label: reciter.name,
    detail: [reciter.bitrate, reciter.kind === "translation" ? reciter.language : null]
      .filter(Boolean)
      .join(" · "),
  })),
}));

export default function SurahScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ number?: string; verse?: string }>();
  const numberParam = Array.isArray(params.number) ? params.number[0] : params.number;
  const verseParam = Array.isArray(params.verse) ? params.verse[0] : params.verse;
  const surahNumber = Math.min(114, Math.max(1, Number.parseInt(numberParam ?? "1", 10) || 1));
  const initialVerse = Number.parseInt(verseParam ?? "", 10);
  const surah = useMemo(() => getSurah(surahNumber), [surahNumber]);
  const { settings, update, palette, appearance } = useSettings();
  const { isBookmarked, toggleBookmark, saveLastRead } = useReadingState();
  const audio = useSurahAudio(surah, settings.reciter);
  const translation = useTranslation(surahNumber, settings.translation);
  const info = translationInfo(settings.translation);

  const [selected, setSelected] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [translationOpen, setTranslationOpen] = useState(false);
  const [reciterOpen, setReciterOpen] = useState(false);

  const listRef = useRef<FlatList<RawVerse>>(null);
  const surahNumberRef = useRef(surahNumber);
  surahNumberRef.current = surahNumber;

  const scrollToVerse = useCallback(
    (verseNumber: number, animated = false) => {
      const index = surah.verses.findIndex((verse) => verse.n === verseNumber);
      if (index < 0) return;
      listRef.current?.scrollToIndex({ index, animated, viewPosition: 0.08 });
    },
    [surah],
  );

  // Opening a surah (including adjacently via replace) resets the surface and
  // honours a verse anchor from search or a bookmark.
  useEffect(() => {
    setSelected(null);
    const target = Number.isInteger(initialVerse) ? initialVerse : null;
    const timer = setTimeout(() => {
      if (target !== null) scrollToVerse(target, false);
      else listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, 340);
    return () => clearTimeout(timer);
  }, [surahNumber, initialVerse, scrollToVerse]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const visible = viewableItems.find(
        (token) => token.isViewable && token.item && (token.item as RawVerse).n > 0,
      );
      if (!visible) return;
      const verse = visible.item as RawVerse;
      saveLastRead({ surahNumber: surahNumberRef.current, verseNumber: verse.n });
    },
  ).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 55 }).current;

  // Follow the recitation when requested; never while the reader scrolls.
  useEffect(() => {
    if (!settings.autoScroll) return;
    if (audio.status !== "playing" || !audio.current) return;
    scrollToVerse(audio.current.n, true);
  }, [audio.current, audio.status, settings.autoScroll, scrollToVerse]);

  const onSelect = useCallback(
    (verseNumber: number) => {
      haptics.select();
      setSelected((current) => (current === verseNumber ? null : verseNumber));
    },
    [],
  );

  const onBookmark = useCallback(
    (verseNumber: number) => {
      const added = toggleBookmark({ surahNumber, verseNumber });
      if (added) haptics.success();
      else haptics.tap();
    },
    [surahNumber, toggleBookmark],
  );

  const onPlay = useCallback(
    (verse: RawVerse) => {
      audio.play(verse);
      if (verse.n > 0) saveLastRead({ surahNumber, verseNumber: verse.n });
    },
    [audio, saveLastRead, surahNumber],
  );

  const translationFor = (verse: RawVerse): string | null => {
    if (settings.translation === "en") return verse.en;
    return translation.verses?.[verse.n] ?? null;
  };

  const legend = useMemo(() => {
    if (!settings.tajweed) return { rules: [] as string[], unavailable: 0 };
    const rules = new Set<string>();
    let unavailable = 0;
    for (const verse of surah.verses) {
      const rendered = renderTajweed(verse.ar, verse.tw, KNOWN_RULES);
      if (rendered.status === "ok") rendered.appliedRules.forEach((rule) => rules.add(rule));
      if (rendered.status === "unavailable") unavailable++;
    }
    return { rules: [...rules].sort(), unavailable };
  }, [settings.tajweed, surah]);

  const selectedVerse = selected
    ? surah.verses.find((verse) => verse.n === selected) ?? null
    : null;

  const shareSelected = async () => {
    if (!selectedVerse) return;
    const text = translationFor(selectedVerse);
    await Share.share({
      message: `﴿${selectedVerse.ar}﴾\n\n${text ? `${text}\n\n` : ""}Quran ${surah.name} ${surah.n}:${selectedVerse.n} · Mushafly`,
    });
  };

  const header = (
    <View>
      <View style={styles.surahHeader}>
        <Text style={[styles.meta, { color: palette.muted }]}>
          SURAH {surah.n} · {surah.verseCount} VERSES
        </Text>
        <Text lang="ar" style={[styles.arabicTitle, { color: palette.text }]}>
          {surah.arabicName}
        </Text>
        <Text style={[styles.englishTitle, { color: palette.text }]}>{surah.name}</Text>
        <Text style={[styles.meta, { color: palette.muted, marginTop: 8 }]}>
          {surah.place} · {surah.type}
        </Text>
        <View style={[styles.ornamentLine, { backgroundColor: palette.frameRule }]} />
      </View>

      {settings.tajweed && legend.rules.length > 0 ? (
        <View style={styles.legend}>
          <Text style={[styles.legendTitle, { color: palette.muted }]}>TAJWEED KEY</Text>
          <View style={styles.legendItems}>
            {legend.rules.map((rule) => (
              <View key={rule} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: tajweedColor(rule, appearance) }]}
                />
                <Text style={[styles.legendLabel, { color: palette.muted }]}>
                  {ruleInfo(rule).label}
                </Text>
              </View>
            ))}
          </View>
          {legend.unavailable > 0 ? (
            <Text style={[styles.legendNote, { color: palette.muted }]}>
              {legend.unavailable} verse{legend.unavailable === 1 ? " is" : "s are"} shown plain:
              the source annotations do not align exactly.
            </Text>
          ) : null}
        </View>
      ) : null}

      {translation.status === "loading" ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={palette.accent} />
          <Text style={[styles.status, { color: palette.muted }]}>
            Loading {translationLabel(info)}…
          </Text>
        </View>
      ) : translation.status === "error" ? (
        <Text style={[styles.status, { color: palette.muted }]}>
          The {translationLabel(info)} could not be prepared, so the English translation
          remains on screen. Reading is unaffected.
        </Text>
      ) : null}
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      <View style={[styles.surahNav, { borderTopColor: palette.border }]}>
        {[surahNumber - 1, surahNumber + 1].map((neighbor, index) => {
          if (neighbor < 1 || neighbor > 114) return <View key={index} style={styles.navCard} />;
          const meta = getSurah(neighbor);
          const next = index === 1;
          return (
            <Pressable
              key={neighbor}
              accessibilityRole="button"
              accessibilityLabel={`${next ? "Next" : "Previous"} surah: ${meta.name}`}
              onPress={() =>
                router.replace({
                  pathname: "/surah/[number]",
                  params: { number: String(neighbor) },
                })
              }
              style={({ pressed }) => [
                styles.navCard,
                { borderColor: palette.border, backgroundColor: palette.surface },
                pressed && { opacity: 0.7 },
              ]}
            >
              <View style={[styles.navLabelRow, next && { justifyContent: "flex-end" }]}>
                {!next ? <ArrowLeft size={13} color={palette.muted} /> : null}
                <Text style={[styles.navLabel, { color: palette.muted }]}>
                  {next ? "Next surah" : "Previous surah"}
                </Text>
                {next ? <ArrowRight size={13} color={palette.muted} /> : null}
              </View>
              <View style={[styles.navNames, next && { flexDirection: "row-reverse" }]}>
                <Text
                  lang="ar"
                  style={[styles.navArabic, { color: palette.muted }]}
                >
                  {meta.arabicName}
                </Text>
                <Text style={[styles.navName, { color: palette.text }]}>{meta.name}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.attribution, { borderTopColor: palette.border }]}>
        <Text style={[styles.attributionText, { color: palette.muted }]}>
          Arabic, Tajweed and audio from quranjson at revision {SOURCE.commit.slice(0, 7)}.
          Translations and commentary: {TRANSLATIONS.length} datasets. Recitation:{" "}
          {reciterInfo(settings.reciter).name}.
        </Text>
        <Text style={[styles.attributionText, { color: palette.muted, marginTop: 8 }]}>
          Verse text is rendered from the pinned source records. Search and highlighting
          never modify the displayed Quranic string. This app is a reading aid; it is not a
          substitute for a qualified teacher or a printed mushaf.
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.navBar,
          {
            paddingTop: insets.top,
            backgroundColor: palette.background,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.navRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
          >
            <ChevronLeft size={24} color={palette.text} strokeWidth={1.8} />
          </Pressable>
          <View style={styles.navTitleWrap}>
            <Text numberOfLines={1} style={[styles.navTitle, { color: palette.text }]}>
              {surah.name}
            </Text>
            <Text style={[styles.navSubtitle, { color: palette.muted }]}>
              {surah.verseCount} verses
            </Text>
          </View>
          <View style={styles.navActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tajweed highlighting"
              accessibilityState={{ selected: settings.tajweed }}
              onPress={() => update({ tajweed: !settings.tajweed })}
              style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
            >
              <Highlighter
                size={19}
                color={settings.tajweed ? palette.accent : palette.muted}
                strokeWidth={1.8}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Translation"
              onPress={() => setTranslationOpen(true)}
              style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
            >
              <Languages size={19} color={palette.muted} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reading settings"
              onPress={() => setSettingsOpen(true)}
              style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
            >
              <SlidersHorizontal size={18} color={palette.muted} strokeWidth={1.8} />
            </Pressable>
          </View>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={surah.verses}
        keyExtractor={(verse) => `${surah.n}:${verse.n}`}
        renderItem={({ item }) => (
          <VerseCard
            surah={surah}
            verse={item}
            settings={settings}
            palette={palette}
            appearance={appearance}
            translation={item.n === 0 ? null : translationFor(item)}
            bookmarked={item.n > 0 && isBookmarked(surah.n, item.n)}
            selected={selected === item.n}
            active={audio.current?.n === item.n}
            playing={audio.status === "playing" && audio.current?.n === item.n}
            onSelect={onSelect}
            onToggleBookmark={onBookmark}
            onPlay={onPlay}
          />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        contentContainerStyle={[
          styles.list,
          {
            paddingBottom:
              (audio.current ? 130 : 24) + insets.bottom + (selected ? 66 : 0),
          },
        ]}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={9}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollToIndexFailed={(failure) => {
          listRef.current?.scrollToOffset({
            offset: failure.averageItemLength * failure.index,
            animated: false,
          });
          setTimeout(() => {
            listRef.current?.scrollToIndex({
              index: failure.index,
              animated: false,
              viewPosition: 0.08,
            });
          }, 120);
        }}
      />

      {selectedVerse ? (
        <View
          style={[
            styles.actionWrap,
            { bottom: insets.bottom + (audio.current ? 118 : 12) },
          ]}
        >
          <GlassSurface palette={palette} appearance={appearance} radius={22}>
            <View style={styles.actionRow}>
              <Text style={[styles.actionRef, { color: palette.muted }]}>
                {surah.n}:{selectedVerse.n}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bookmark verse"
                onPress={() => onBookmark(selectedVerse.n)}
                style={styles.action}
              >
                <Bookmark
                  size={18}
                  color={isBookmarked(surah.n, selectedVerse.n) ? palette.accent : palette.text}
                  fill={isBookmarked(surah.n, selectedVerse.n) ? palette.accent : "transparent"}
                  strokeWidth={1.8}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Play verse"
                onPress={() => onPlay(selectedVerse)}
                style={styles.action}
              >
                <Play size={18} color={palette.text} strokeWidth={1.8} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share verse"
                onPress={() => void shareSelected()}
                style={styles.action}
              >
                <Share2 size={18} color={palette.text} strokeWidth={1.8} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close verse actions"
                onPress={() => setSelected(null)}
                style={styles.action}
              >
                <X size={17} color={palette.muted} strokeWidth={1.8} />
              </Pressable>
            </View>
          </GlassSurface>
        </View>
      ) : null}

      <AudioBar
        audio={audio}
        surah={surah}
        palette={palette}
        appearance={appearance}
        bottomInset={insets.bottom}
      />

      <ReaderSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        palette={palette}
        appearance={appearance}
        settings={settings}
        update={update}
        onTranslationPress={() => {
          setSettingsOpen(false);
          setTimeout(() => setTranslationOpen(true), 220);
        }}
        onReciterPress={() => {
          setSettingsOpen(false);
          setTimeout(() => setReciterOpen(true), 220);
        }}
      />

      <OptionSheet
        visible={translationOpen}
        title="Translation"
        subtitle={`${TRANSLATIONS.length} datasets`}
        sections={TRANSLATION_SECTIONS}
        value={settings.translation}
        onSelect={(value) => {
          update({ translation: value, showTranslation: true });
          setTranslationOpen(false);
        }}
        onClose={() => setTranslationOpen(false)}
      />

      <OptionSheet
        visible={reciterOpen}
        title="Reciter"
        subtitle={`${RECITERS.length} audited editions`}
        sections={RECITER_SECTIONS}
        value={settings.reciter}
        onSelect={(value) => {
          update({ reciter: value });
          setReciterOpen(false);
        }}
        onClose={() => setReciterOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  navBar: { borderBottomWidth: StyleSheet.hairlineWidth, zIndex: 30 },
  navRow: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    gap: 4,
  },
  navButton: { padding: 6 },
  navTitleWrap: { flex: 1, marginLeft: 2 },
  navTitle: { fontFamily: fonts.serif, fontSize: 16.5 },
  navSubtitle: { fontSize: 10, marginTop: 1 },
  navActions: { flexDirection: "row", alignItems: "center" },
  list: { paddingHorizontal: 18 },
  surahHeader: { alignItems: "center", paddingTop: 30, paddingBottom: 12 },
  meta: { fontSize: 9.5, letterSpacing: 1.4, fontWeight: "600" },
  arabicTitle: {
    fontFamily: fonts.arabic,
    fontSize: 48,
    lineHeight: 76,
    writingDirection: "rtl",
    marginTop: 6,
  },
  englishTitle: { fontFamily: fonts.serif, fontSize: 25, marginTop: -4 },
  ornamentLine: { width: 46, height: 1, marginTop: 20, opacity: 0.7 },
  legend: { paddingTop: 6, paddingBottom: 14 },
  legendTitle: { fontSize: 9, letterSpacing: 1.3, fontWeight: "600", marginBottom: 7 },
  legendItems: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  legendLabel: { fontSize: 10 },
  legendNote: { fontSize: 10.5, lineHeight: 15, marginTop: 8 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 10 },
  status: { fontSize: 11, lineHeight: 16, paddingBottom: 10 },
  footer: { paddingTop: 26 },
  surahNav: {
    flexDirection: "row",
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 18,
  },
  navCard: { flex: 1, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, padding: 12, minHeight: 78 },
  navLabelRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  navLabel: { fontSize: 10.5 },
  navNames: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, marginTop: 8 },
  navArabic: { fontFamily: fonts.arabic, fontSize: 21, writingDirection: "rtl" },
  navName: { fontSize: 12.5, fontWeight: "500", flexShrink: 1 },
  attribution: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 24, paddingTop: 16 },
  attributionText: { fontSize: 10.5, lineHeight: 16 },
  actionWrap: { position: "absolute", left: 60, right: 60, zIndex: 35 },
  actionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, height: 48 },
  actionRef: { fontSize: 11.5, fontVariant: ["tabular-nums"], minWidth: 32 },
  action: { padding: 8 },
});
