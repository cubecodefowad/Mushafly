import * as Haptics from "expo-haptics";

/** Subtle, purposeful feedback. Never fired while merely reading. */
export const haptics = {
  select(): void {
    void Haptics.selectionAsync().catch(() => undefined);
  },
  tap(): void {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  success(): void {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
  },
};
