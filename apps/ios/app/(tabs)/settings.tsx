import { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check } from "lucide-react-native";
import { OptionSheet, type SheetSection } from "@/components/OptionSheet";
import { Segmented } from "@/components/Segmented";
import { Card, ChevronRow, ScreenHeader, SectionLabel, TAB_BAR_INSET } from "@/components/Layout";
import { ACTIVE_GROUPS, RECITERS, reciterInfo } from "@/data/reciters";
import {
  TRANSLATIONS,
  groupedTranslations,
  translationInfo,
  translationLabel,
} from "@/data/translations";
import { SOURCE } from "@/data/quran";
import { useReadingState } from "@/state/reading";
import { useSettings } from "@/state/settings";
import { haptics } from "@/lib/haptics";
import { MUSHAF_THEMES, fonts, resolvePalette, type MushafTheme } from "@/theme/tokens";
import type { ThemePreference } from "@/lib/storage";

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const TRANSLATION_SECTIONS: SheetSection[] = groupedTranslations().map((group) => ({
  title: group.label,
  options: group.translations.map((translation) => ({
    value: translation.languageCode,
    label: translationLabel(translation),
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

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { palette, appearance, settings, update, reset } = useSettings();
  const { bookmarks, clearBookmarks, clearLastRead } = useReadingState();
  const [translationOpen, setTranslationOpen] = useState(false);
  const [reciterOpen, setReciterOpen] = useState(false);
  const translation = translationInfo(settings.translation);
  const reciter = reciterInfo(settings.reciter);

  const confirmClearBookmarks = () => {
    Alert.alert("Clear bookmarks?", "All saved verse references on this device will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => {
          clearBookmarks();
          haptics.success();
        },
      },
    ]);
  };

  const confirmReset = () => {
    Alert.alert("Reset reading settings?", "Appearance, type sizes and reading options return to their defaults.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: reset },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        alwaysBounceVertical
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 18, paddingBottom: TAB_BAR_INSET + insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Preferences"
          title="Settings"
          description="Everything is stored on this device. No account, no analytics, no reading history leaves the app."
        />

        <View style={styles.section}>
          <SectionLabel>Appearance</SectionLabel>
          <Card>
            <View style={styles.cardPad}>
              <Segmented
                options={THEME_OPTIONS}
                value={settings.theme}
                onChange={(theme) => update({ theme })}
                label="Appearance"
              />
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <SectionLabel>Reading page</SectionLabel>
          <View style={styles.mushafGrid}>
            {MUSHAF_THEMES.map((theme) => {
              const active = settings.mushaf === theme.id;
              const preview = resolvePalette(appearance, theme.id);
              return (
                <Pressable
                  key={theme.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    haptics.select();
                    update({ mushaf: theme.id as MushafTheme });
                  }}
                  style={[
                    styles.mushafCard,
                    {
                      borderColor: active ? palette.accent : palette.border,
                      backgroundColor: preview.background,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: preview.surface,
                        borderColor: theme.id === "plain" ? preview.border : preview.frameRule,
                      },
                    ]}
                  >
                    <Text style={[styles.swatchArabic, { color: preview.text }]}>﷽</Text>
                    <View style={[styles.swatchLine, { backgroundColor: preview.muted }]} />
                    <View
                      style={[styles.swatchLine, { backgroundColor: preview.muted, width: "60%" }]}
                    />
                  </View>
                  <View style={styles.mushafLabelRow}>
                    <Text style={[styles.mushafLabel, { color: preview.text }]}>{theme.label}</Text>
                    {active ? <Check size={12} color={palette.accent} strokeWidth={2.4} /> : null}
                  </View>
                  <Text style={[styles.mushafNote, { color: preview.muted }]} numberOfLines={2}>
                    {theme.description}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <SectionLabel>Type</SectionLabel>
          <Card>
            <View style={styles.cardPad}>
              <View style={styles.sliderHead}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Arabic size</Text>
                <Text style={[styles.value, { color: palette.muted }]}>
                  {settings.arabicSize}px
                </Text>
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
              <View style={[styles.sliderHead, { marginTop: 6 }]}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Translation size</Text>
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
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <SectionLabel>Content</SectionLabel>
          <Card>
            <ChevronRow
              title="Translation"
              value={translationLabel(translation)}
              onPress={() => setTranslationOpen(true)}
            />
            <ChevronRow
              title="Reciter"
              value={reciter.name}
              onPress={() => setReciterOpen(true)}
              last
            />
          </Card>
          <Text style={[styles.attribution, { color: palette.muted }]}>
            {TRANSLATIONS.length} datasets across{" "}
            {new Set(TRANSLATIONS.map((item) => item.language)).size} languages.{" "}
            {translation.translator} · {translation.source}.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionLabel>Reading options</SectionLabel>
          <Card>
            <ToggleRow
              title="Show translation"
              hint="The Arabic ayah is always shown."
              value={settings.showTranslation}
              onChange={(value) => update({ showTranslation: value })}
            />
            <ToggleRow
              title="Tajweed highlighting"
              hint="Source annotations that align exactly."
              value={settings.tajweed}
              onChange={(value) => update({ tajweed: value })}
            />
            <ToggleRow
              title="Follow the recitation"
              hint="Scroll to the verse that is playing."
              value={settings.autoScroll}
              onChange={(value) => update({ autoScroll: value })}
              last
            />
          </Card>
        </View>

        <View style={styles.section}>
          <SectionLabel>Your data</SectionLabel>
          <Card>
            <ChevronRow
              title="Bookmarks"
              value={`${bookmarks.length} saved`}
              onPress={() => {
                if (bookmarks.length === 0) return;
                confirmClearBookmarks();
              }}
            />
            <ChevronRow
              title="Reading position"
              value="Clear"
              onPress={() => {
                clearLastRead();
                haptics.success();
              }}
            />
            <ChevronRow title="Reset reading settings" value="" onPress={confirmReset} last />
          </Card>
        </View>

        <View style={styles.section}>
          <SectionLabel>Source and accuracy</SectionLabel>
          <Card>
            <View style={styles.cardPad}>
              <Text style={[styles.sourceTitle, { color: palette.text }]}>
                Quran text, Tajweed and audio
              </Text>
              <Text style={[styles.sourceBody, { color: palette.muted }]}>
                Arabic, Tajweed annotations and the default recitation come from
                quranjson at revision {SOURCE.commit.slice(0, 7)} (MIT). Translations and
                commentary add {TRANSLATIONS.length - 3} Tanzil datasets. Every Arabic
                string is displayed exactly as the pinned source records it; search and
                highlighting never modify it.
              </Text>
              <Text style={[styles.sourceBody, { color: palette.muted, marginTop: 8 }]}>
                Verse audio is streamed and never downloaded for offline recitation, by
                design. Reading, search, bookmarks and settings work offline.
              </Text>
              <View style={styles.legalLinks}>
                {[
                  { label: "Accuracy and sources", url: "https://www.mushafly.com/accuracy/" },
                  { label: "Privacy", url: "https://www.mushafly.com/privacy/" },
                  { label: "Terms", url: "https://www.mushafly.com/terms/" },
                ].map((link) => (
                  <Pressable
                    key={link.url}
                    onPress={() => void Linking.openURL(link.url)}
                    hitSlop={6}
                  >
                    <Text style={[styles.legalLink, { color: palette.accent }]}>{link.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </Card>
        </View>

        <Text style={[styles.version, { color: palette.muted }]}>
          Mushafly 1.0 · native iOS reader · 114 surahs · 6,236 verses
        </Text>
      </ScrollView>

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

function ToggleRow({
  title,
  hint,
  value,
  onChange,
  last,
}: {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
}) {
  const { palette } = useSettings();
  return (
    <View
      style={[
        styles.toggleRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
      ]}
    >
      <View style={styles.toggleText}>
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
  screen: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20 },
  section: { marginTop: 28 },
  cardPad: { padding: 14 },
  sliderHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowTitle: { fontSize: 14.5 },
  rowHint: { fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  value: { fontSize: 12, fontVariant: ["tabular-nums"] },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    minHeight: 56,
    paddingVertical: 8,
  },
  toggleText: { flex: 1 },
  mushafGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  mushafCard: {
    width: "48%",
    flexGrow: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 10,
  },
  swatch: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 10,
    gap: 4,
    minHeight: 74,
    justifyContent: "center",
  },
  swatchArabic: { fontFamily: fonts.arabic, fontSize: 20, writingDirection: "rtl" },
  swatchLine: { height: 2, borderRadius: 1, opacity: 0.3, width: "85%" },
  mushafLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  mushafLabel: { fontSize: 12.5, fontWeight: "500" },
  mushafNote: { fontSize: 10, lineHeight: 14, marginTop: 2 },
  attribution: { fontSize: 11.5, lineHeight: 17, marginTop: 8 },
  sourceTitle: { fontSize: 14, fontWeight: "500" },
  sourceBody: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  legalLinks: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 14 },
  legalLink: { fontSize: 12, fontWeight: "500" },
  version: { fontSize: 11, textAlign: "center", marginTop: 28 },
});
