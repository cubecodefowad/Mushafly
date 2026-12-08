import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useSettings } from "@/state/settings";
import { haptics } from "@/lib/haptics";

type Props<T extends string> = {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label?: string;
};

const INSET = 2;
const DRAG_THRESHOLD = 6;

export function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  const { palette } = useSettings();
  const [width, setWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const itemWidth = width > 0 ? (width - INSET * 2) / options.length : 0;
  const thumbX = useRef(new Animated.Value(0)).current;
  const dragOrigin = useRef(0);
  const lastIndex = useRef(activeIndex);
  const indexRef = useRef(activeIndex);
  const itemWidthRef = useRef(itemWidth);
  const optionsRef = useRef(options);

  indexRef.current = activeIndex;
  itemWidthRef.current = itemWidth;
  optionsRef.current = options;
  lastIndex.current = activeIndex;

  useEffect(() => {
    if (itemWidth <= 0) return;
    Animated.spring(thumbX, {
      toValue: activeIndex * itemWidth,
      speed: 22,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, itemWidth, thumbX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > DRAG_THRESHOLD && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => {
          thumbX.stopAnimation();
          dragOrigin.current = indexRef.current * itemWidthRef.current;
        },
        onPanResponderMove: (_, gesture) => {
          const max = itemWidthRef.current * (optionsRef.current.length - 1);
          const next = Math.max(0, Math.min(max, dragOrigin.current + gesture.dx));
          thumbX.setValue(next);

          const nearest = Math.round(next / Math.max(itemWidthRef.current, 1));
          if (nearest !== lastIndex.current) {
            lastIndex.current = nearest;
            haptics.select();
          }
        },
        onPanResponderRelease: (_, gesture) => {
          const max = itemWidthRef.current * (optionsRef.current.length - 1);
          const next = Math.max(0, Math.min(max, dragOrigin.current + gesture.dx));
          const nearest = Math.round(next / Math.max(itemWidthRef.current, 1));
          const option = optionsRef.current[nearest];
          Animated.spring(thumbX, {
            toValue: nearest * itemWidthRef.current,
            speed: 22,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
          if (option && option.value !== optionsRef.current[indexRef.current]?.value) {
            onChange(option.value);
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(thumbX, {
            toValue: indexRef.current * itemWidthRef.current,
            speed: 22,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        },
      }),
    [onChange, thumbX],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0 && next !== width) setWidth(next);
  };

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={onLayout}
      {...panResponder.panHandlers}
      style={[styles.wrap, { backgroundColor: palette.surfaceMuted, borderColor: palette.border }]}
    >
      {itemWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: itemWidth,
              backgroundColor: palette.surface,
              transform: [{ translateX: thumbX }],
            },
          ]}
        />
      ) : null}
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
            style={styles.item}
          >
            <Text
              numberOfLines={1}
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
    padding: INSET,
    position: "relative",
  },
  thumb: {
    position: "absolute",
    left: INSET,
    top: INSET,
    bottom: INSET,
    borderRadius: 9,
  },
  item: { flex: 1, borderRadius: 9, paddingVertical: 7, alignItems: "center" },
  text: { fontSize: 12.5, textTransform: "capitalize" },
  activeText: { fontWeight: "600" },
});
