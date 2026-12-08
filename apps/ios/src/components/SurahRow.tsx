import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { SurahMeta } from "@/data/quran";
import { useSettings } from "@/state/settings";
import { fonts } from "@/theme/tokens";

type Props = { surah: SurahMeta; onPress: (number: number) => void };

function SurahRowComponent({ surah, onPress }: Props) {
  const { palette } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Surah ${surah.number}, ${surah.name}`}
      onPress={() => onPress(surah.number)}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: palette.border },
        pressed && { backgroundColor: palette.highlight },
      ]}
    >
      <Text style={[styles.number, { color: palette.muted }]}>
        {String(surah.number).padStart(3, "0")}
      </Text>
      <View style={styles.middle}>
        <Text numberOfLines={1} style={[styles.name, { color: palette.text }]}>
          {surah.name}
        </Text>
        <Text style={[styles.meta, { color: palette.muted }]}>
          {surah.place} · {surah.verseCount} verses
        </Text>
      </View>
      <Text lang="ar" style={[styles.arabic, { color: palette.text }]}>
        {surah.arabicName}
      </Text>
    </Pressable>
  );
}

export const SurahRow = memo(SurahRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  number: { fontSize: 11, fontVariant: ["tabular-nums"], width: 30 },
  middle: { flex: 1, minWidth: 0 },
  name: { fontSize: 15.5, fontWeight: "500" },
  meta: { fontSize: 11.5, marginTop: 2 },
  arabic: { fontFamily: fonts.arabic, fontSize: 23, writingDirection: "rtl" },
});
