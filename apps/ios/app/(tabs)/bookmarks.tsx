import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUpRight, Bookmark, Trash2 } from "lucide-react-native";
import { ScreenHeader, TAB_BAR_INSET } from "@/components/Layout";
import { getMeta, getSurah } from "@/data/quran";
import { loadTranslation, translationInfo } from "@/data/translations";
import { useReadingState } from "@/state/reading";
import { useSettings } from "@/state/settings";
import { fonts } from "@/theme/tokens";

export default function BookmarksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, settings, appearance } = useSettings();
  const { bookmarks, loaded, removeBookmark, updateBookmarkLabel } = useReadingState();
  const [translations, setTranslations] = useState<Record<number, Record<number, string>>>({});
  const info = translationInfo(settings.translation);

  useEffect(() => {
    let cancelled = false;
    const surahs = [...new Set(bookmarks.map((bookmark) => bookmark.reference.surahNumber))];
    Promise.all(
      surahs.map(async (surah) => [surah, await loadTranslation(settings.translation, surah)] as const),
    )
      .then((entries) => {
        if (cancelled) return;
        setTranslations(Object.fromEntries(entries));
      })
      .catch(() => {
        if (!cancelled) setTranslations({});
      });
    return () => {
      cancelled = true;
    };
  }, [bookmarks, settings.translation]);

  const header = (
    <View>
      <ScreenHeader
        eyebrow="Your reading"
        title="Bookmarks"
        description={
          bookmarks.length > 0
            ? `${bookmarks.length} saved verse${bookmarks.length === 1 ? "" : "s"} · local to this device`
            : undefined
        }
      />
    </View>
  );

  const editLabel = (id: string, current?: string) => {
    Alert.prompt(
      "Bookmark label",
      "An optional note for this verse.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: (value?: string) => updateBookmarkLabel(id, value ?? ""),
        },
      ],
      "plain-text",
      current ?? "",
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <FlatList
        data={loaded ? bookmarks : []}
        keyExtractor={(bookmark) => bookmark.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: insets.top + 18, paddingBottom: TAB_BAR_INSET + insets.bottom + 24 },
        ]}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loaded ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Bookmark size={22} color={palette.accent} strokeWidth={1.5} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>Nothing saved yet.</Text>
              <Text style={[styles.emptyBody, { color: palette.muted }]}>
                Tap the bookmark control beside any verse. References are kept on this
                device; no account or server is involved.
              </Text>
              <Pressable
                onPress={() => router.push({ pathname: "/surah/[number]", params: { number: "1" } })}
                style={({ pressed }) => [
                  styles.emptyButton,
                  { backgroundColor: palette.accent },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[styles.emptyButtonText, { color: palette.background }]}>
                  Read Al-Fatiha
                </Text>
              </Pressable>
            </View>
          ) : undefined
        }
        renderItem={({ item: bookmark }) => {
          const { surahNumber, verseNumber } = bookmark.reference;
          const meta = getMeta(surahNumber);
          const verse = getSurah(surahNumber).verses.find((candidate) => candidate.n === verseNumber);
          const translation = translations[surahNumber]?.[verseNumber];
          return (
            <View style={[styles.item, { borderBottomColor: palette.border }]}>
              <View style={styles.itemTop}>
                <View style={styles.itemText}>
                  <Text style={[styles.itemMeta, { color: palette.muted }]}>
                    SURAH {surahNumber} · {meta.name.toUpperCase()} · VERSE {verseNumber}
                  </Text>
                  {bookmark.label ? (
                    <Pressable onPress={() => editLabel(bookmark.id, bookmark.label)}>
                      <Text style={[styles.label, { color: palette.accent }]}>{bookmark.label}</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove bookmark"
                  onPress={() => removeBookmark(bookmark.id)}
                  hitSlop={10}
                  style={({ pressed }) => [styles.trash, pressed && { opacity: 0.5 }]}
                >
                  <Trash2 size={16} color={palette.muted} strokeWidth={1.7} />
                </Pressable>
              </View>

              {verse ? (
                <Text lang="ar" style={[styles.arabic, { color: palette.text }]} numberOfLines={3}>
                  {verse.ar}
                </Text>
              ) : null}

              {translation ? (
                <Text
                  style={[
                    styles.translation,
                    {
                      color: palette.muted,
                      textAlign: info.direction === "rtl" ? "right" : "left",
                      writingDirection: info.direction === "rtl" ? "rtl" : "ltr",
                      fontFamily:
                        info.htmlLang === "ur"
                          ? fonts.urdu
                          : info.htmlLang === "ar"
                            ? fonts.arabic
                            : undefined,
                    },
                  ]}
                  numberOfLines={2}
                >
                  {translation}
                </Text>
              ) : null}

              <View style={styles.itemFooter}>
                <Pressable onPress={() => editLabel(bookmark.id, bookmark.label)} hitSlop={8}>
                  <Text style={[styles.smallLink, { color: palette.muted }]}>
                    {bookmark.label ? "Edit label" : "Add label"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/surah/[number]",
                      params: { number: String(surahNumber), verse: String(verseNumber) },
                    })
                  }
                  hitSlop={8}
                  style={styles.openRow}
                >
                  <Text style={[styles.openLink, { color: palette.accent }]}>Open verse</Text>
                  <ArrowUpRight size={13} color={palette.accent} />
                </Pressable>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          bookmarks.length > 0 ? (
            <Text style={[styles.footnote, { color: palette.muted }]}>
              Bookmarks reference surah and verse numbers only; Quranic text is always read
              from the pinned source files. Malformed saved data is ignored.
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
  emptyCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: "center",
    marginTop: 20,
  },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 23, marginTop: 14 },
  emptyBody: { fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 8, maxWidth: 300 },
  emptyButton: { borderRadius: 12, paddingHorizontal: 20, height: 42, justifyContent: "center", marginTop: 18 },
  emptyButtonText: { fontSize: 13.5, fontWeight: "600" },
  item: { paddingVertical: 17, borderBottomWidth: StyleSheet.hairlineWidth },
  itemTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  itemText: { flex: 1 },
  itemMeta: { fontSize: 9.5, letterSpacing: 0.9, fontWeight: "600" },
  label: { fontSize: 13.5, fontWeight: "500", marginTop: 6 },
  trash: { padding: 4 },
  arabic: { fontFamily: fonts.arabic, fontSize: 26, lineHeight: 48, writingDirection: "rtl", marginTop: 8 },
  translation: { fontSize: 13, lineHeight: 20, marginTop: 4 },
  itemFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  smallLink: { fontSize: 11.5 },
  openRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  openLink: { fontSize: 12, fontWeight: "500" },
  footnote: { fontSize: 11, lineHeight: 17, marginTop: 20 },
});
