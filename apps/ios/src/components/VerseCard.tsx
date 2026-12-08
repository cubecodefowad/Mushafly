import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Bookmark, Pause, Play } from "lucide-react-native";
import { TajweedText, tajweedUnavailable } from "@/components/TajweedText";
import type { RawVerse, SurahData } from "@/data/quran";
import { translationInfo } from "@/data/translations";
import type { ReaderSettings } from "@/lib/storage";
import { fonts, type Appearance, type Palette } from "@/theme/tokens";

type Props = {
  surah: SurahData;
  verse: RawVerse;
  settings: ReaderSettings;
  palette: Palette;
  appearance: Appearance;
  translation?: string | null;
  bookmarked: boolean;
  selected: boolean;
  active: boolean;
  playing: boolean;
  onSelect: (verseNumber: number) => void;
  onToggleBookmark: (verseNumber: number) => void;
  onPlay: (verse: RawVerse) => void;
};

function VerseCardComponent({
  surah,
  verse,
  settings,
  palette,
  appearance,
  translation,
  bookmarked,
  selected,
  active,
  playing,
  onSelect,
  onToggleBookmark,
  onPlay,
}: Props) {
  const isBismillah = verse.n === 0;
  const info = translationInfo(settings.translation);
  const rtl = info.direction === "rtl";
  const urdu = info.htmlLang === "ur";
  const unavailable = tajweedUnavailable(verse, settings.tajweed);

  return (
    <View
      style={[
        styles.card,
        { borderBottomColor: palette.border },
        selected && { backgroundColor: palette.highlight, borderRadius: 14 },
      ]}
    >
      <View style={[styles.metaRow, isBismillah && { justifyContent: "center" }]}>
        {isBismillah ? (
          <Text style={[styles.bismillahLabel, { color: palette.muted }]}>Bismillah</Text>
        ) : (
          <View style={styles.numberWrap}>
            <View
              style={[
                styles.badge,
                {
                  borderColor: active ? palette.accent : palette.border,
                  backgroundColor: active ? palette.accent : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: active ? palette.background : palette.muted },
                ]}
              >
                {verse.n}
              </Text>
            </View>
            {active ? (
              <Text style={[styles.playingLabel, { color: palette.accent }]}>
                {playing ? "Playing" : "Selected"}
              </Text>
            ) : null}
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Play verse ${verse.n}`}
            disabled={!verse.au}
            hitSlop={8}
            onPress={() => onPlay(verse)}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            {active && playing ? (
              <Pause size={16} color={palette.accent} strokeWidth={1.8} />
            ) : (
              <Play
                size={16}
                color={verse.au ? palette.muted : palette.border}
                strokeWidth={1.8}
              />
            )}
          </Pressable>
          {!isBismillah ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={bookmarked ? "Remove bookmark" : "Bookmark verse"}
              hitSlop={8}
              onPress={() => onToggleBookmark(verse.n)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Bookmark
                size={16}
                color={bookmarked ? palette.accent : palette.muted}
                fill={bookmarked ? palette.accent : "transparent"}
                strokeWidth={1.8}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Select ${surah.name} verse ${verse.n}`}
        onPress={() => onSelect(verse.n)}
        onLongPress={() => onPlay(verse)}
      >
        <TajweedText
          verse={verse}
          enabled={settings.tajweed}
          size={settings.arabicSize}
          color={palette.text}
          appearance={appearance}
          centered={isBismillah}
        />
      </Pressable>

      {unavailable ? (
        <Text style={[styles.note, { color: palette.muted }]}>
          Tajweed highlighting is unavailable for this verse: the source annotations do
          not align with the displayed text.
        </Text>
      ) : null}

      {settings.showTranslation && !isBismillah ? (
        translation ? (
          <Text
            lang={info.htmlLang ?? settings.translation}
            style={[
              styles.translation,
              {
                color: palette.muted,
                fontSize: settings.translationSize,
                lineHeight: Math.round(settings.translationSize * (urdu ? 2.1 : 1.55)),
                textAlign: rtl ? "right" : "left",
                writingDirection: rtl ? "rtl" : "ltr",
                fontFamily: urdu ? fonts.urdu : info.htmlLang === "ar" ? fonts.arabic : undefined,
              },
            ]}
          >
            {translation}
          </Text>
        ) : (
          <Text style={[styles.note, { color: palette.muted }]}>
            Translation unavailable in the selected dataset.
          </Text>
        )
      ) : null}
    </View>
  );
}

export const VerseCard = memo(VerseCardComponent);

const styles = StyleSheet.create({
  card: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 18,
    paddingTop: 6,
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 32,
  },
  numberWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  badgeText: { fontSize: 11, fontVariant: ["tabular-nums"], fontWeight: "500" },
  playingLabel: {
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    fontWeight: "600",
  },
  bismillahLabel: {
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    paddingTop: 10,
  },
  actions: { flexDirection: "row", alignItems: "center" },
  iconButton: { padding: 6, marginLeft: 2 },
  pressed: { opacity: 0.55 },
  note: { fontSize: 11, lineHeight: 16, marginTop: 8 },
  translation: { marginTop: 12, paddingRight: 2 },
});
