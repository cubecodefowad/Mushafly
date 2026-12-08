import { Pressable, StyleSheet, Text, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/build/layouts/Tabs";
import { BookOpen, Bookmark, Search, SlidersHorizontal } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassSurface } from "@/components/GlassSurface";
import { useSettings } from "@/state/settings";
import { haptics } from "@/lib/haptics";

const ICONS = {
  index: BookOpen,
  search: Search,
  bookmarks: Bookmark,
  settings: SlidersHorizontal,
} as const;

const LABELS: Record<string, string> = {
  index: "Read",
  search: "Search",
  bookmarks: "Bookmarks",
  settings: "Settings",
};

/**
 * A floating Liquid Glass tab bar. On iOS 26 the system material is used; older
 * versions get a native blur that keeps the same shape and contrast.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { palette, appearance } = useSettings();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <GlassSurface palette={palette} appearance={appearance} radius={30} style={styles.bar}>
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const name = route.name.split("/")[0].replace("index", "index");
            const Icon = ICONS[name as keyof typeof ICONS] ?? BookOpen;
            const label = LABELS[name] ?? route.name;
            const color = focused ? palette.accent : palette.muted;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    haptics.select();
                    navigateToTab(route.key);
                  }
                }}
                style={styles.item}
              >
                <View style={[styles.iconWrap, focused && { backgroundColor: palette.highlight }]}>
                  <Icon size={20} color={color} strokeWidth={focused ? 2 : 1.7} />
                </View>
                <Text style={[styles.label, { color }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 14, right: 14, bottom: 0 },
  bar: { paddingHorizontal: 6, paddingVertical: 6 },
  row: { flexDirection: "row", alignItems: "center" },
  item: { flex: 1, alignItems: "center", paddingVertical: 3, gap: 2 },
  iconWrap: {
    width: 48,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 10.5, fontWeight: "500", letterSpacing: 0.1 },
});
