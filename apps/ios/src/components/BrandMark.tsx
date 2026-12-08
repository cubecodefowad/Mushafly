import { Image, StyleSheet } from "react-native";
import { useSettings } from "@/state/settings";

const LIGHT = require("../../assets/images/mark-light.png");
const DARK = require("../../assets/images/mark-dark.png");

export function BrandMark({ size = 22 }: { size?: number }) {
  const { appearance } = useSettings();
  return (
    <Image
      source={appearance === "dark" ? DARK : LIGHT}
      style={[styles.mark, { width: size, height: size }]}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  mark: { resizeMode: "contain" },
});
