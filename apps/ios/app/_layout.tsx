import { useEffect } from "react";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { setAudioModeAsync } from "expo-audio";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SettingsProvider, useSettings } from "@/state/settings";
import { ReadingStateProvider } from "@/state/reading";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    AmiriQuran: require("../assets/fonts/AmiriQuran-Regular.ttf"),
    NotoNastaliqUrdu: require("../assets/fonts/NotoNastaliqUrdu-Regular.ttf"),
  });

  useEffect(() => {
    // Background playback, silent-switch playback and an exclusive session so
    // a phone call or another player pauses recitation instead of mixing it.
    void setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      allowsRecording: false,
      shouldPlayInBackground: true,
      shouldRouteThroughEarpiece: false,
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ReadingStateProvider>
          <RootStack />
        </ReadingStateProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

function RootStack() {
  const { palette, appearance } = useSettings();
  return (
    <>
      <StatusBar style={appearance === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="surah/[number]" />
      </Stack>
    </>
  );
}
