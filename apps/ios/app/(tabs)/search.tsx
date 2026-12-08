import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUpRight, Search } from "lucide-react-native";
import { Segmented } from "@/components/Segmented";
import { ScreenHeader, TAB_BAR_INSET } from "@/components/Layout";
import { getMeta } from "@/data/quran";
import {
  excerptFor,
  loadSearchIndex,
  normalize,
  searchQuran,
  type SearchIndex,
  type SearchMode,
} from "@/data/search";
import { useSettings } from "@/state/settings";
import { fonts } from "@/theme/tokens";

const MODES: Array<{ value: SearchMode; label: string }> = [
  { value: "all", label: "All" },
  { value: "arabic", label: "Arabic" },
  { value: "english", label: "English" },
];

const EXAMPLES = [
  { label: "Mercy", query: "mercy" },
  { label: "Patience", query: "patience" },
  { label: "الرحمن", query: "الرحمن" },
];

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette } = useSettings();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [mode, setMode] = useState<SearchMode>("all");
  const [index, setIndex] = useState<SearchIndex | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debounced.trim().length < 2 || index) return;
    // The 3.6 MiB derived index is read only once a search exists, exactly as
    // on the web reader, so the screen opens instantly.
    const timer = setTimeout(() => {
      try {
        setIndex(loadSearchIndex());
      } catch {
        setIndex(null);
      }
    }, 10);
    return () => clearTimeout(timer);
  }, [debounced, index]);

  const normalizedQuery = normalize(debounced).trim();
  const results = useMemo(() => {
    if (!index || !normalizedQuery) return null;
    return searchQuran(index.entries, debounced, mode);
  }, [index, normalizedQuery, debounced, mode]);

  const open = (surah: number, verse: number) => {
    router.push({
      pathname: "/surah/[number]",
      params: { number: String(surah), verse: String(verse) },
    });
  };

  const header = (
    <View>
      <ScreenHeader
        eyebrow="Search"
        title="Find a verse."
        description="Search the Arabic source text or the Itani English translation. Diacritics and common Arabic letter variants are matched on a derived index; the displayed Quranic text is never altered."
      />

      <View
        style={[
          styles.searchBox,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Search size={17} color={palette.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Arabic word or English phrase…"
          placeholderTextColor={palette.muted}
          style={[styles.input, { color: palette.text }]}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          autoFocus={false}
          accessibilityLabel="Search the Quran"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10}>
            <Text style={[styles.clear, { color: palette.muted }]}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.modeRow}>
        <Segmented options={MODES} value={mode} onChange={setMode} label="Search language" />
      </View>

      {results ? (
        <Text style={[styles.status, { color: palette.muted }]}>
          {results.total.toLocaleString()} match{results.total === 1 ? "" : "es"}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <FlatList
        data={results?.matches ?? []}
        keyExtractor={(match) => `${match.entry.s}:${match.entry.v}`}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { paddingTop: insets.top + 18, paddingBottom: TAB_BAR_INSET + insets.bottom + 20 },
        ]}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            {debounced.trim().length >= 2 && !index ? (
              <ActivityIndicator color={palette.accent} />
            ) : normalizedQuery && results ? (
              <>
                <Text style={[styles.emptyTitle, { color: palette.text }]}>
                  No verses match “{debounced.trim()}”.
                </Text>
                <Text style={[styles.emptyBody, { color: palette.muted }]}>
                  Try a shorter word, a different spelling, or switch the language
                  filter. Arabic search ignores vowel marks.
                </Text>
              </>
            ) : (
              <View
                style={[
                  styles.hintCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.emptyBody, { color: palette.muted }]}>
                  Enter at least two letters. Arabic diacritics are optional, so
                </Text>
                <Text style={[styles.hintArabic, { color: palette.text }]}>الرحمن</Text>
                <Text style={[styles.emptyBody, { color: palette.muted }]}>
                  finds the same verses as the fully vocalized form.
                </Text>
                <View style={styles.examples}>
                  {EXAMPLES.map((example) => (
                    <Pressable
                      key={example.query}
                      onPress={() => {
                        setQuery(example.query);
                        setDebounced(example.query);
                      }}
                      style={[styles.chip, { borderColor: palette.border }]}
                    >
                      <Text style={[styles.chipText, { color: palette.muted }]}>
                        {example.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        }
        renderItem={({ item: { entry, matched } }) => {
          const meta = getMeta(entry.s);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => open(entry.s, entry.v)}
              style={({ pressed }) => [
                styles.result,
                { borderBottomColor: palette.border },
                pressed && { backgroundColor: palette.highlight },
              ]}
            >
              <View style={styles.resultTop}>
                <Text style={[styles.resultMeta, { color: palette.muted }]}>
                  SURAH {entry.s} · {meta.name.toUpperCase()} · VERSE {entry.v}
                </Text>
                <ArrowUpRight size={14} color={palette.muted} />
              </View>
              <Text
                lang="ar"
                style={[styles.resultArabic, { color: palette.text }]}
                numberOfLines={3}
              >
                {excerptFor(
                  entry.a,
                  matched === "arabic" || mode !== "english" ? normalizedQuery : "",
                  175,
                )}
              </Text>
              <Text
                style={[styles.resultEnglish, { color: palette.muted }]}
                numberOfLines={3}
              >
                {excerptFor(
                  entry.t,
                  matched === "english" || mode !== "arabic" ? normalizedQuery : "",
                  190,
                )}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          results && results.total > results.matches.length ? (
            <Text style={[styles.status, { color: palette.muted, marginTop: 14 }]}>
              Showing the first {results.matches.length} of {results.total} matches. Refine the
              query to narrow the results.
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 20 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 13,
    height: 48,
    paddingHorizontal: 12,
    marginTop: 18,
  },
  input: { flex: 1, fontSize: 15, height: "100%" },
  clear: { fontSize: 12 },
  modeRow: { marginTop: 12, width: 220 },
  status: { fontSize: 11.5, marginTop: 14 },
  empty: { paddingTop: 14 },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 21, textAlign: "center", marginTop: 26 },
  emptyBody: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  hintCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginTop: 8,
  },
  hintArabic: {
    fontFamily: fonts.arabic,
    fontSize: 24,
    writingDirection: "rtl",
    textAlign: "center",
    marginVertical: 6,
  },
  examples: { flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap" },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 12 },
  result: { paddingVertical: 16, paddingHorizontal: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  resultTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultMeta: { fontSize: 9.5, letterSpacing: 0.9, fontWeight: "600" },
  resultArabic: { fontFamily: fonts.arabic, fontSize: 23, lineHeight: 42, writingDirection: "rtl", marginTop: 6 },
  resultEnglish: { fontSize: 13, lineHeight: 19, marginTop: 4 },
});
