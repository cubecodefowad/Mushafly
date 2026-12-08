import { Text, View } from "react-native";
import { Link } from "expo-router";
import { useSettings } from "@/state/settings";
import { fonts } from "@/theme/tokens";

export default function NotFound() {
  const { palette } = useSettings();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: palette.background,
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
        gap: 12,
      }}
    >
      <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: palette.text }}>
        This page is not part of Mushafly.
      </Text>
      <Link href="/" style={{ color: palette.accent, fontSize: 14 }}>
        Return to the surah directory
      </Link>
    </View>
  );
}
