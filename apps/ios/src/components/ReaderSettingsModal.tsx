import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, X } from "lucide-react-native";
import { GlassSurface } from "@/components/GlassSurface";
import { reciterInfo } from "@/data/reciters";
import { translationInfo, translationLabel } from "@/data/translations";
import type { ReaderSettings } from "@/lib/storage";
import type { Appearance, Palette } from "@/theme/tokens";
import { fonts } from "@/theme/tokens";

type Props = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
  appearance: Appearance;
  settings: ReaderSettings;
  update: (patch: Partial<ReaderSettings>) => void;
  onTranslationPress: () => void;
  onReciterPress: () => void;
};

/** Reading preferences, reachable without leaving the surah. */
export function ReaderSettingsModal({
  visible,
  onClose,
  palette,
  appearance,
  settings,
  update,
  onTranslationPress,
  onReciterPress,
}: Props) {
  const insets = useSafeAreaInsets();
  const translation = translationInfo(settings.translation);
  const reciter = reciterInfo(settings.reciter);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close settings" />
      <View style={[styles.wrap, { paddingBottom: insets.bottom + 8 }]}>
        <GlassSurface palette={palette} appearance={appearance} radius={26} style={styles.sheet}>
          <View style={[styles.head, { borderBottomColor: palette.border }]}>
            <View>
              <Text style={[styles.eyebrow, { color: palette.muted }]}>PREFERENCES</Text>
              <Text style={[styles.title, { color: palette.text }]}>Reading settings</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close settings">
              <X size={20} color={palette.muted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            bounces
          >
            <View style={styles.sliderRow}>
              <View style={styles.sliderText}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Arabic size</Text>
                <Text style={[styles.rowHint, { color: palette.muted }]}>
                  Independent of the translation.
                </Text>
              </View>
              <Text style={[styles.value, { color: palette.muted }]}>{settings.arabicSize}px</Text>
            </View>
            <Slider
              minimumValue={24}
              maximumValue={56}
              step={1}
              value={settings.arabicSize}
              onValueChange={(value) => update({ arabicSize: Math.round(value) })}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.border}
              thumbTintColor={palette.accent}
              accessibilityLabel="Arabic text size"
            />

            <View style={styles.sliderRow}>
              <View style={styles.sliderText}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Translation size</Text>
                <Text style={[styles.rowHint, { color: palette.muted }]}>
                  Set separately from Arabic.
                </Text>
              </View>
              <Text style={[styles.value, { color: palette.muted }]}>
                {settings.translationSize}px
              </Text>
            </View>
            <Slider
              minimumValue={14}
              maximumValue={26}
              step={1}
              value={settings.translationSize}
              onValueChange={(value) => update({ translationSize: Math.round(value) })}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.border}
              thumbTintColor={palette.accent}
              accessibilityLabel="Translation text size"
            />

            <Pressable
              onPress={onTranslationPress}
              style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.6 }]}
            >
              <View style={styles.linkText}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Translation</Text>
                <Text style={[styles.rowHint, { color: palette.muted }]} numberOfLines={1}>
                  {translationLabel(translation)} · {translation.translator}
                </Text>
              </View>
              <ChevronRight size={18} color={palette.muted} />
            </Pressable>

            <Pressable
              onPress={onReciterPress}
              style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.6 }]}
            >
              <View style={styles.linkText}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Reciter</Text>
                <Text style={[styles.rowHint, { color: palette.muted }]} numberOfLines={1}>
                  {reciter.name}
                  {reciter.bitrate ? ` · ${reciter.bitrate}` : ""}
                </Text>
              </View>
              <ChevronRight size={18} color={palette.muted} />
            </Pressable>

            <ToggleRow
              title="Show translation"
              hint="The Arabic ayah is always shown."
              value={settings.showTranslation}
              onChange={(value) => update({ showTranslation: value })}
              palette={palette}
            />
            <ToggleRow
              title="Tajweed highlighting"
              hint="Only source annotations that align exactly."
              value={settings.tajweed}
              onChange={(value) => update({ tajweed: value })}
              palette={palette}
            />
            <ToggleRow
              title="Follow the recitation"
              hint="Scroll to the verse that is playing."
              value={settings.autoScroll}
              onChange={(value) => update({ autoScroll: value })}
              palette={palette}
            />
          </ScrollView>
        </GlassSurface>
      </View>
    </Modal>
  );
}

function ToggleRow({
  title,
  hint,
  value,
  onChange,
  palette,
}: {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
  palette: Palette;
}) {
  return (
    <View style={[styles.toggleRow, { borderTopColor: palette.border }]}>
      <View style={styles.linkText}>
        <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
        <Text style={[styles.rowHint, { color: palette.muted }]}>{hint}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: palette.accent, false: palette.border }}
        accessibilityLabel={title}
      />
    </View>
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
  wrap: { position: "absolute", left: 8, right: 8, bottom: 0, maxHeight: "88%" },
  sheet: { flexShrink: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eyebrow: { fontSize: 9.5, letterSpacing: 1.4, fontWeight: "600" },
  title: { fontFamily: fonts.serif, fontSize: 21, marginTop: 3 },
  body: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 22 },
  sliderRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 10,
  },
  sliderText: { flex: 1 },
  rowTitle: { fontSize: 14.5 },
  rowHint: { fontSize: 11.5, marginTop: 2 },
  value: { fontSize: 12, fontVariant: ["tabular-nums"] },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(128,128,128,0.25)",
    marginTop: 12,
  },
  linkText: { flex: 1 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
});
