import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings } from "@/state/settings";
import { fonts } from "@/theme/tokens";

/** Space reserved for the floating tab bar. */
export const TAB_BAR_INSET = 92;

export function ScreenHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  const { palette } = useSettings();
  return (
    <View style={styles.header}>
      <Text style={[styles.eyebrow, { color: palette.muted }]}>{eyebrow.toUpperCase()}</Text>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: palette.muted }]}>{description}</Text>
      ) : null}
    </View>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  const { palette } = useSettings();
  return (
    <Text style={[styles.sectionLabel, { color: palette.muted }]}>
      {String(children).toUpperCase()}
    </Text>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { palette } = useSettings();
  return (
    <View
      style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      {children}
    </View>
  );
}

export function ChevronRow({
  title,
  value,
  onPress,
  last,
}: {
  title: string;
  value?: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { palette } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
      {value ? (
        <Text numberOfLines={1} style={[styles.rowValue, { color: palette.muted }]}>
          {value}
        </Text>
      ) : null}
      <Text style={[styles.chevron, { color: palette.muted }]}>›</Text>
    </Pressable>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const { palette } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: palette.background,
        paddingTop: 0,
        paddingBottom: 0,
      }}
    >
      <View style={{ height: 0 }} />
      {children}
      <View style={{ height: 0 }} />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ height: insets.top }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 10, paddingBottom: 6 },
  eyebrow: { fontSize: 10.5, letterSpacing: 1.6, fontWeight: "600" },
  title: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 40,
    marginTop: 8,
    letterSpacing: -0.6,
  },
  description: { fontSize: 14, lineHeight: 21, marginTop: 10 },
  sectionLabel: { fontSize: 10.5, letterSpacing: 1.3, fontWeight: "600", marginBottom: 8 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    minHeight: 50,
    gap: 10,
  },
  rowTitle: { fontSize: 15, flexShrink: 0 },
  rowValue: { fontSize: 13, flex: 1, textAlign: "right" },
  chevron: { fontSize: 20, marginTop: -2 },
});
