import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSettings } from "@/state/settings";
import { haptics } from "@/lib/haptics";

type Props<T extends string> = {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label?: string;
};

export function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  const { palette } = useSettings();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.wrap, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              haptics.select();
              onChange(option.value);
            }}
            style={[styles.item, active && { backgroundColor: palette.surface }]}
          >
            <Text
              style={[
                styles.text,
                { color: active ? palette.text : palette.muted },
                active && styles.activeText,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 2,
  },
  item: { flex: 1, borderRadius: 9, paddingVertical: 7, alignItems: "center" },
  text: { fontSize: 12.5, textTransform: "capitalize" },
  activeText: { fontWeight: "600" },
});
