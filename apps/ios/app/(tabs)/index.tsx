import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, Bookmark, Search } from "lucide-react-native";
import { BrandMark } from "@/components/BrandMark";
import { SurahRow } from "@/components/SurahRow";
import { TAB_BAR_INSET } from "@/components/Layout";
import { SURAH_META, TOTAL_VERSES, getMeta, type SurahMeta } from "@/data/quran";
import { onTabReselect } from "@/lib/tabEvents";
import { useSettings } from "@/state/settings";
import { useReadingState } from "@/state/reading";
import { fonts } from "@/theme/tokens";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette } = useSettings();
  const { lastRead, bookmarks, loaded } = useReadingState();
  const [filter, setFilter] = useState("");
  const listRef = useRef<FlatList<SurahMeta>>(null);

  useEffect(
    () =>
      onTabReselect("index", () => {
        listRef.current?.scrollToOffset({ offset: 0, animated: true });
      }),
    [],
  );

  const surahs = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return SURAH_META;
    return SURAH_META.filter((surah) =>
      `${surah.number} ${surah.name} ${surah.arabicName} ${surah.place}`
        .toLowerCase()
        .includes(needle),
    );
  }, [filter]);

  const openSurah = (number: number, verse?: number) => {
    router.push({
      pathname: "/surah/[number]",
      params: verse ? { number: String(number), verse: String(verse) } : { number: String(number) },
    });
  };

  const resumeMeta = lastRead ? getMeta(lastRead.reference.surahNumber) : null;

  const header = (
    <View>
      <View style={styles.brandRow}>
        <BrandMark size={22} />
        <Text style={[styles.brand, { color: palette.muted }]}>MUSHAFLY</Text>
      </View>

      <Text style={[styles.headline, { color: palette.text }]}>
        A quiet place to read the Quran.
      </Text>
      <Text style={[styles.intro, { color: palette.muted }]}>
        All 114 surahs in Arabic, with 68 translations, source-derived Tajweed and
        verse-by-verse recitation. Your place is kept privately on this device.
      </Text>

      <Pressable
        accessibilityRole="search"
        onPress={() => router.push("/search")}
        style={({ pressed }) => [
          styles.searchBar,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
          pressed && { opacity: 0.75 },
        ]}
      >
        <Search size={16} color={palette.muted} />
        <Text style={[styles.searchPlaceholder, { color: palette.muted }]}>
          Search Arabic or English…
        </Text>
      </Pressable>

      <View
        style={[
          styles.continueCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.continueTop}>
          <View style={styles.continueText}>
            <Text style={[styles.eyebrow, { color: palette.muted }]}>
              {lastRead ? "CONTINUE READING" : "BEGIN HERE"}
            </Text>
            <Text style={[styles.continueTitle, { color: palette.text }]}>
              {resumeMeta?.name ?? "Al-Fatiha"}
            </Text>
            <Text style={[styles.continueMeta, { color: palette.muted }]}>
              {lastRead
                ? `Surah ${lastRead.reference.surahNumber} · Verse ${lastRead.reference.verseNumber}`
                : "Seven verses to open the Book. Your place is remembered as you read."}
            </Text>
          </View>
          <Text lang="ar" style={[styles.continueArabic, { color: palette.accent }]}>
            {resumeMeta?.arabicName ?? "الفاتحة"}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={!loaded}
          onPress={() =>
            lastRead
              ? openSurah(lastRead.reference.surahNumber, lastRead.reference.verseNumber)
              : openSurah(1)
          }
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: palette.accent },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.primaryLabel, { color: palette.background }]}>
            {lastRead ? "Resume reading" : "Start reading"}
          </Text>
          <ArrowRight size={15} color={palette.background} />
        </Pressable>

        <View style={[styles.continueFooter, { borderTopColor: palette.border }]}>
          <Text style={[styles.footerText, { color: palette.muted }]}>
            {bookmarks.length === 0
              ? "No bookmarks yet"
              : `${bookmarks.length} bookmark${bookmarks.length === 1 ? "" : "s"}`}
          </Text>
          <Pressable onPress={() => router.push("/bookmarks")} hitSlop={8}>
            <Text style={[styles.footerLink, { color: palette.accent }]}>View bookmarks</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.facts}>
        <View style={styles.fact}>
          <Bookmark size={13} color={palette.muted} />
          <Text style={[styles.factText, { color: palette.muted }]}>
            {TOTAL_VERSES.toLocaleString()} verses · private on-device bookmarks
          </Text>
        </View>
      </View>

      <View style={[styles.directoryHead, { borderBottomColor: palette.border }]}>
        <View style={styles.directoryTitleWrap}>
          <Text style={[styles.eyebrow, { color: palette.muted }]}>DIRECTORY</Text>
          <Text style={[styles.directoryTitle, { color: palette.text }]}>The Surahs</Text>
        </View>
        <View
          style={[
            styles.filterBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Search size={14} color={palette.muted} />
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Filter"
            placeholderTextColor={palette.muted}
            style={[styles.filterInput, { color: palette.text }]}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            accessibilityLabel="Filter surahs"
          />
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <FlatList
        ref={listRef}
        data={surahs}
        keyExtractor={(surah) => String(surah.number)}
        renderItem={({ item }) => <SurahRow surah={item} onPress={openSurah} />}
        ListHeaderComponent={header}
        ListFooterComponent={
          <Text style={[styles.count, { color: palette.muted }]}>
            {filter
              ? `${surahs.length} of ${SURAH_META.length} surahs`
              : "114 surahs · Arabic text from the pinned quranjson source"}
          </Text>
        }
        contentContainerStyle={[
          styles.list,
          { paddingTop: insets.top + 18, paddingBottom: TAB_BAR_INSET + insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        windowSize={9}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 20 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brand: { fontSize: 10.5, letterSpacing: 2.1, fontWeight: "600" },
  headline: {
    fontFamily: fonts.serif,
    fontSize: 38,
    lineHeight: 43,
    letterSpacing: -1,
    marginTop: 22,
    maxWidth: 330,
  },
  intro: { fontSize: 14, lineHeight: 21, marginTop: 14, maxWidth: 360 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 13,
    height: 46,
    paddingHorizontal: 13,
    marginTop: 22,
  },
  searchPlaceholder: { fontSize: 14 },
  continueCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginTop: 18,
  },
  continueTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  continueText: { flex: 1 },
  eyebrow: { fontSize: 10, letterSpacing: 1.5, fontWeight: "600" },
  continueTitle: { fontFamily: fonts.serif, fontSize: 25, marginTop: 7 },
  continueMeta: { fontSize: 12.5, lineHeight: 18, marginTop: 4 },
  continueArabic: { fontFamily: fonts.arabic, fontSize: 30, writingDirection: "rtl" },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    height: 44,
    marginTop: 16,
  },
  primaryLabel: { fontSize: 14, fontWeight: "600" },
  continueFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 15,
    paddingTop: 12,
  },
  footerText: { fontSize: 11.5 },
  footerLink: { fontSize: 11.5, fontWeight: "500" },
  facts: { marginTop: 14 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
  factText: { fontSize: 11.5 },
  directoryHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
    marginTop: 32,
  },
  directoryTitleWrap: { flex: 1 },
  directoryTitle: { fontFamily: fonts.serif, fontSize: 27, marginTop: 5 },
  filterBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    height: 36,
    paddingHorizontal: 9,
    width: 124,
  },
  filterInput: { flex: 1, fontSize: 12.5, height: "100%" },
  count: { fontSize: 11.5, marginTop: 18 },
});
