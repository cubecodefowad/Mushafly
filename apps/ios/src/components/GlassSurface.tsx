import type { ReactNode } from "react";
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import type { Appearance, Palette } from "@/theme/tokens";

type Props = {
  children: ReactNode;
  palette: Palette;
  appearance: Appearance;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
  clear?: boolean;
  interactive?: boolean;
};

/**
 * System-native Liquid Glass on iOS 26+, and a native blur fallback on older
 * iOS versions. Used for navigation chrome and floating controls only — never
 * behind Quranic text.
 */
export function GlassSurface({
  children,
  palette,
  appearance,
  style,
  radius = 28,
  intensity = 70,
  clear = false,
  interactive = false,
}: Props) {
  const base = [
    styles.base,
    { borderRadius: radius, borderColor: palette.border },
    style,
  ];

  // The glass API check is the one that matters for rendering: Expo Go can
  // report the compatibility design while still exposing UIGlassEffect. The
  // material supplies its own body, so tinting it here only flattens it.
  if (Platform.OS === "ios" && isGlassEffectAPIAvailable()) {
    return (
      <GlassView
        glassEffectStyle={clear ? "clear" : "regular"}
        colorScheme={appearance}
        isInteractive={interactive}
        style={base}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <BlurView
      intensity={intensity}
      tint={appearance === "dark" ? "dark" : "light"}
      style={[base, { backgroundColor: palette.glassTint }]}
    >
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
});
