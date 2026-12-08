import { Pressable, StyleSheet, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import {
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react-native";
import { GlassSurface } from "@/components/GlassSurface";
import type { AudioController } from "@/hooks/useSurahAudio";
import type { SurahData } from "@/data/quran";
import { fonts, type Appearance, type Palette } from "@/theme/tokens";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

type Props = {
  audio: AudioController;
  surah: SurahData;
  palette: Palette;
  appearance: Appearance;
  bottomInset: number;
};

/**
 * Floating recitation controls. The bar is glass chrome and sits below the
 * reading surface, never behind Arabic text. Online playback only.
 */
export function AudioBar({ audio, surah, palette, appearance, bottomInset }: Props) {
  if (!audio.current && !audio.error) return null;

  const label = audio.current
    ? audio.current.n === 0
      ? "Bismillah"
      : `Verse ${audio.current.n}`
    : "Audio";
  const playing = audio.status === "playing";

  return (
    <View style={[styles.wrap, { bottom: bottomInset + 10 }]} pointerEvents="box-none">
      <GlassSurface palette={palette} appearance={appearance} radius={24} style={styles.bar}>
        <View style={styles.row}>
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous verse"
              disabled={!audio.canPrev}
              onPress={audio.previous}
              style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
            >
              <SkipBack size={17} color={palette.text} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={playing ? "Pause recitation" : "Play recitation"}
              onPress={audio.toggle}
              style={({ pressed }) => [
                styles.play,
                { backgroundColor: palette.accent },
                pressed && styles.pressed,
              ]}
            >
              {playing ? (
                <Pause size={17} color={palette.background} fill={palette.background} />
              ) : (
                <Play
                  size={17}
                  color={palette.background}
                  fill={palette.background}
                  style={styles.playGlyph}
                />
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next verse"
              disabled={!audio.canNext}
              onPress={audio.next}
              style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
            >
              <SkipForward size={17} color={palette.text} strokeWidth={1.8} />
            </Pressable>
          </View>

          <View style={styles.track}>
            <View style={styles.trackHeader}>
              <Text numberOfLines={1} style={[styles.title, { color: palette.text }]}>
                {surah.name}
                <Text style={{ color: palette.muted }}> · {label}</Text>
              </Text>
              <Text style={[styles.time, { color: palette.muted }]}>
                {formatTime(audio.time)} / {formatTime(audio.duration)}
              </Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={audio.duration > 0 ? audio.duration : 1}
              value={Math.min(audio.time, audio.duration || 0)}
              onSlidingComplete={audio.seek}
              disabled={!audio.duration}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.border}
              thumbTintColor={palette.accent}
              accessibilityLabel="Playback position"
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Repeat current verse"
            accessibilityState={{ selected: audio.repeat }}
            onPress={audio.toggleRepeat}
            style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
          >
            <Repeat
              size={16}
              color={audio.repeat ? palette.accent : palette.muted}
              strokeWidth={1.8}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close audio player"
            onPress={audio.stop}
            style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
          >
            <X size={16} color={palette.muted} strokeWidth={1.8} />
          </Pressable>
        </View>

        {audio.error ? (
          <View style={[styles.errorRow, { borderTopColor: palette.border }]}>
            <Text style={[styles.errorText, { color: palette.muted }]}>{audio.error}</Text>
            {audio.current?.au ? (
              <Pressable onPress={audio.retry} hitSlop={8}>
                <Text style={[styles.retry, { color: palette.accent }]}>Try again</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12, zIndex: 40 },
  bar: { paddingHorizontal: 10, paddingVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  controls: { flexDirection: "row", alignItems: "center" },
  icon: { padding: 7 },
  pressed: { opacity: 0.55 },
  play: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 1,
  },
  playGlyph: { marginLeft: 2 },
  track: { flex: 1, minWidth: 0, marginHorizontal: 4 },
  trackHeader: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  title: { fontSize: 11, fontFamily: fonts.serif, flexShrink: 1 },
  time: { fontSize: 10, fontVariant: ["tabular-nums"] },
  slider: { height: 22, width: "100%", marginTop: -2 },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  errorText: { flex: 1, fontSize: 10.5, lineHeight: 14 },
  retry: { fontSize: 11, fontWeight: "600" },
});
