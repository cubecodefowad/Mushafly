import { useMemo, useState } from "react";
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, Search, X } from "lucide-react-native";
import { GlassSurface } from "@/components/GlassSurface";
import { useSettings } from "@/state/settings";
import { haptics } from "@/lib/haptics";
import { fonts } from "@/theme/tokens";

export type SheetOption = { value: string; label: string; detail?: string };
export type SheetSection = { title: string; options: SheetOption[] };

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  sections: SheetSection[];
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
};

/**
 * Searchable native-style picker. The translation (68) and reciter (71) lists
 * are long, so both grouping and filtering are available.
 */
export function OptionSheet({
  visible,
  title,
  subtitle,
  sections,
  value,
  onSelect,
  onClose,
}: Props) {
  const { palette, appearance } = useSettings();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return sections
      .map((section) => ({
        title: section.title,
        options: section.options.filter(
          (option) =>
            !needle ||
            `${option.label} ${option.detail ?? ""} ${section.title}`
              .toLocaleLowerCase()
              .includes(needle),
        ),
      }))
      .filter((section) => section.options.length > 0);
  }, [query, sections]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => setQuery("")}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close picker" />
      <View style={[styles.sheetWrap, { paddingBottom: insets.bottom + 8 }]}>
        <GlassSurface palette={palette} appearance={appearance} radius={26} style={styles.sheet}>
          <View style={[styles.head, { borderBottomColor: palette.border }]}>
            <View style={styles.headText}>
              <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.subtitle, { color: palette.muted }]}>{subtitle}</Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={10}
            >
              <X size={20} color={palette.muted} />
            </Pressable>
          </View>

          <View
            style={[styles.searchBox, { backgroundColor: palette.surfaceMuted }]}
          >
            <Search size={15} color={palette.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Filter"
              placeholderTextColor={palette.muted}
              style={[styles.searchInput, { color: palette.text }]}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              accessibilityLabel="Filter options"
            />
          </View>

          <FlatList
            data={rows}
            keyExtractor={(section) => section.title}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            renderItem={({ item: section }) => (
              <View>
                <Text style={[styles.groupTitle, { color: palette.muted }]}>
                  {section.title.toUpperCase()}
                </Text>
                {section.options.map((option) => {
                  const active = option.value === value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        haptics.select();
                        onSelect(option.value);
                      }}
                      style={({ pressed }) => [
                        styles.option,
                        { borderBottomColor: palette.border },
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <View style={styles.optionText}>
                        <Text style={[styles.optionLabel, { color: palette.text }]}>
                          {option.label}
                        </Text>
                        {option.detail ? (
                          <Text style={[styles.optionDetail, { color: palette.muted }]}>
                            {option.detail}
                          </Text>
                        ) : null}
                      </View>
                      {active ? <Check size={17} color={palette.accent} strokeWidth={2.2} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
            ListEmptyComponent={
              <Text style={[styles.empty, { color: palette.muted }]}>Nothing matches “{query}”.</Text>
            }
          />
        </GlassSurface>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  sheetWrap: { position: "absolute", left: 8, right: 8, bottom: 0 },
  sheet: { maxHeight: "82%" },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headText: { flex: 1 },
  title: { fontFamily: fonts.serif, fontSize: 21 },
  subtitle: { fontSize: 12, marginTop: 3 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
  },
  searchInput: { flex: 1, fontSize: 14, height: "100%" },
  list: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 18 },
  groupTitle: {
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: "600",
    marginTop: 14,
    marginBottom: 2,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: { flex: 1 },
  optionLabel: { fontSize: 15 },
  optionDetail: { fontSize: 11.5, marginTop: 2 },
  empty: { textAlign: "center", paddingVertical: 28, fontSize: 13 },
});
