import { useMemo } from "react";
import { StyleSheet, Text } from "react-native";
import { KNOWN_RULES } from "@/data/tajweed-rules";
import { renderTajweed } from "@/data/tajweed";
import type { RawVerse } from "@/data/quran";
import { fonts, tajweedColor, type Appearance } from "@/theme/tokens";

type Props = {
  verse: RawVerse;
  enabled: boolean;
  size: number;
  color: string;
  appearance: Appearance;
  centered?: boolean;
};

/**
 * Renders the source Arabic string as-is. Tajweed is expressed only by colour
 * on exact source ranges; if a verse's annotations cannot be applied
 * faithfully it is shown plain (the reader adds a short explanation).
 */
export function TajweedText({ verse, enabled, size, color, appearance, centered }: Props) {
  const rendered = useMemo(
    () =>
      enabled
        ? renderTajweed(verse.ar, verse.tw, KNOWN_RULES)
        : { status: "none" as const, segments: [{ text: verse.ar }], appliedRules: [] },
    [enabled, verse],
  );

  return (
    <Text
      lang="ar"
      style={[
        styles.arabic,
        {
          fontSize: size,
          lineHeight: Math.round(size * 1.95),
          color,
          textAlign: centered ? "center" : "right",
        },
      ]}
      selectable
    >
      {rendered.segments.map((segment, index) =>
        segment.rule ? (
          <Text key={index} style={{ color: tajweedColor(segment.rule, appearance) }}>
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}

export function tajweedUnavailable(verse: RawVerse, enabled: boolean): boolean {
  if (!enabled) return false;
  return renderTajweed(verse.ar, verse.tw, KNOWN_RULES).status === "unavailable";
}

const styles = StyleSheet.create({
  arabic: {
    fontFamily: fonts.arabic,
    writingDirection: "rtl",
  },
});
