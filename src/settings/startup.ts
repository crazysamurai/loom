import {
  loadPreferences,
  type Preferences,
  type PreferenceStorage,
  type ThemePreference,
} from "./preferences";

export type StartupResult =
  | { status: "ready"; preferences: Preferences }
  | { status: "error" };

export async function loadStartupPreferences(
  storage: PreferenceStorage,
  systemTheme: ThemePreference,
): Promise<StartupResult> {
  try {
    const preferences = await loadPreferences(storage, systemTheme);
    return { status: "ready", preferences };
  } catch {
    return { status: "error" };
  }
}
