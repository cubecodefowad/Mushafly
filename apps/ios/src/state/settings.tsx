import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  parseSettings,
  readStorage,
  writeStorage,
  type ReaderSettings,
} from "@/lib/storage";
import { resolvePalette, type Appearance, type Palette } from "@/theme/tokens";

type SettingsContextValue = {
  settings: ReaderSettings;
  /** Appearance after resolving the `system` preference. */
  appearance: Appearance;
  palette: Palette;
  loaded: boolean;
  update: (patch: Partial<ReaderSettings>) => void;
  reset: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    readStorage(STORAGE_KEYS.settings, parseSettings).then((stored) => {
      if (cancelled) return;
      if (stored) setSettings(stored);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    void writeStorage(STORAGE_KEYS.settings, settings);
  }, [loaded, settings]);

  const update = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const appearance: Appearance =
    settings.theme === "system" ? (systemScheme === "dark" ? "dark" : "light") : settings.theme;

  const palette = useMemo(
    () => resolvePalette(appearance, settings.mushaf),
    [appearance, settings.mushaf],
  );

  const value = useMemo(
    () => ({ settings, appearance, palette, loaded, update, reset }),
    [settings, appearance, palette, loaded, update, reset],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside SettingsProvider");
  return context;
}
