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
  savePreferences,
  themeFromSystem,
  createPreferenceUpdateQueue,
  type Preferences,
  type ThemePreference,
} from "./preferences";
import { loadStartupPreferences } from "./startup";
import StartupScreen from "./StartupScreen";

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
  const initialTheme = useRef(systemTheme).current;
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [startupError, setStartupError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const updateQueue = useRef<
    ReturnType<typeof createPreferenceUpdateQueue> | null
  >(null);
  useEffect(() => {
    let active = true;
    loadStartupPreferences(AsyncStorage, initialTheme).then((result) => {
      if (!active) return;
      if (result.status === "error") {
        setStartupError(true);
      } else {
        setStartupError(false);
        updateQueue.current?.setLatestPreferences(result.preferences);
        setPreferences(result.preferences);
      }
      setRetrying(false);
    });
    return () => { active = false; };
  }, [attempt, initialTheme]);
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
  if (!value) {
    if (!startupError) return null;
    return (
      <StartupScreen
        theme={systemTheme}
        retrying={retrying}
        onRetry={() => {
          if (retrying) return;
          setRetrying(true);
          setAttempt((current) => current + 1);
        }}
      />
    );
  }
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
