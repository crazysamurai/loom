import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import { Colors } from "../colors";
import {
  loadPreferences,
  savePreferences,
  themeFromSystem,
  createPreferenceUpdateQueue,
  type Preferences,
  type ThemePreference,
} from "./preferences";

type SettingsValue = {
  preferences: Preferences;
  updatePreferences(
    change: Partial<Preferences>,
    channelCount?: number,
  ): Promise<string | null>;
};

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const systemTheme = themeFromSystem(useColorScheme());
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const updateQueue = useRef<
    ReturnType<typeof createPreferenceUpdateQueue> | null
  >(null);
  useEffect(() => {
    loadPreferences(AsyncStorage, systemTheme).then((next) => {
      updateQueue.current?.setLatestPreferences(next);
      setPreferences(next);
    });
  }, [systemTheme]);
  if (preferences && !updateQueue.current) {
    updateQueue.current = createPreferenceUpdateQueue(
      preferences,
      (next) => savePreferences(AsyncStorage, next),
      setPreferences,
    );
  }
  const value = useMemo(
    () =>
      preferences && {
        preferences,
        updatePreferences: updateQueue.current!.updatePreferences,
      },
    [preferences],
  );
  if (!value) return null;
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}
export function useSettings() {
  const value = useContext(SettingsContext);
  if (!value)
    throw new Error("useSettings must be used inside SettingsProvider");
  return value;
}
export function useTheme() {
  return useSettings().preferences.theme === "dark"
    ? Colors.dark
    : Colors.light;
}
export function useThemePreference(): ThemePreference {
  return useSettings().preferences.theme;
}
